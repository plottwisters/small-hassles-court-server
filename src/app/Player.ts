import { createGame, joinGame, syncGameData, syncGameDataForPlayer } from "./Game";
import rClient from '@config/redis';
import { getGameByPlayer, updatePlayer, updateGame, getPlayer } from "@utils/dataAccesors";
import { getNextAction, setPlayerStatuses } from "@utils/dataHelpers";
import { Socket } from "socket.io";

import { GameState } from "types/GameState";
import { getActionHandler } from "./Actions";
import { response } from "express";
import { startNextAction } from "@utils/gameHelper";

const PLAYER_PREFIX = 'small-hassles-court:player:';

export function handlePlayerConnection(socket: Socket) {
    // retrieve session id from connection request, default to socket id if not found
    const sessionId: string = socket.handshake.auth.sessionId ?? socket.id;

    storePlayerData(sessionId, socket);

    socket.on('player:input', (data) => handleInfoInput(data, socket, sessionId));

    socket.on('game:create', (data) => createGame(data, socket, sessionId));
    socket.on('game:join', (data) => joinGame(data, socket, sessionId));
    socket.on('game:input', (data, refresh = true) => handlePlayerInput(data, socket, sessionId, refresh));

    socket.on('disconnect', (reason) => handlePlayerDisconnection(socket, reason));

    // if first session, send back ID to client to store locally to persist session
    if (sessionId == socket.id) {
        socket.emit('session:start', { sessionId: socket.id});
    }
    socket['sessionId'] = sessionId;
}

export async function handlePlayerDisconnection(socket: Socket, reason: string) {

    const sessionId = socket['sessionId'];
    const key = `${PLAYER_PREFIX}${sessionId}`;

    const playerData = await rClient.hGetAll(key);
    const hasGameData = Object.keys(playerData).includes('gameCode');

    if (hasGameData) {
        let { game, player } = await getGameByPlayer(sessionId);
        game.disconnections = parseInt(game.disconnections) + 1 + '';
        player.disconnected = 'true';

        await updatePlayer(sessionId, player);
        await updateGame(game.gameCode, game);

        await syncGameData(game.gameCode);
    }
}

const storePlayerData = async (sessionId: string, socket: Socket) => {
    const key = `${PLAYER_PREFIX}${sessionId}`;

    const playerData = await rClient.hGetAll(key);
    const hasGameData = Object.keys(playerData).includes('gameCode');

    await rClient.hSet(key, 'socketId', socket.id);

    if (hasGameData) {
        syncGameDataForPlayer(sessionId);
        socket.join(playerData.gameCode);
    }
}

const handleInfoInput = async (data: any, socket: Socket, sessionId: string) => {
    let player = await getPlayer(sessionId);
    const [field, value] = data;

    player[field] = value.toString();
    await updatePlayer(sessionId, player);
}

const handlePlayerInput = async (data: any, socket: Socket, sessionId: string, refresh: Boolean) => {
    let { game, player } = await getGameByPlayer(sessionId);
    const actionHandler = await getActionHandler(game.currentAction);

    if (actionHandler.handleInput) {
        await actionHandler.handleInput(sessionId, data);
        ({ game, player } = await getGameByPlayer(sessionId));
    }

    let responseCount = parseInt(game.responseCount);
    const reqResponses = parseInt(game.reqResponses);

    responseCount++;
    player.status = 'submitted';
    game.responseCount = responseCount.toString();

    await updatePlayer(sessionId, player);
    await updateGame(game.gameCode, game);

    if (responseCount === reqResponses) {
        await startNextAction(game);
    } else if (refresh) {
        await syncGameData(game.gameCode);
    }
}
