import io from "@config/sockets";
import rClient from "@config/redis";
import { randomBytes } from "crypto";
import { Socket } from "socket.io";

import { PLAYER_PREFIX, GAME_PREFIX } from "@utils/keys";
import { getPlayer, getGame, updateGame, updatePlayer } from "@utils/dataAccesors";
import { setPlayerStatuses, buildGameData, getNextAction } from "@utils/dataHelpers";
import { isBuildCommand, transpileModule } from "typescript";
import { GameState } from "types/GameState";
import { getActionHandler } from "./Actions";
import { startNextAction } from "@utils/gameHelper";
import { buildActionQueue } from "game_data/ActionQueue";
import { getShuffledArr } from "@utils/dataHelpers";


const POSITION = [0, 1];
const COMMON_GROUND = [0, 1, 2];

export const createGame = async (data: any, socket: Socket, sessionId: string) => {
    let gameCode;
    let existingGame: GameState;

    do {
        gameCode = randomBytes(3).toString('hex');
        existingGame = await rClient.hGetAll(`${GAME_PREFIX}${gameCode}`) as unknown as GameState;
    } while (Object.keys(existingGame).length !== 0);

    const positions = getShuffledArr(POSITION);
    const commonGrounds = getShuffledArr(COMMON_GROUND);

    const newGame: GameState = {
        gameCode: gameCode,

        player1: sessionId,
        player2: '',

        scene: 'menu',
        currentAction: 'start',
        actions: JSON.stringify(buildActionQueue(positions.pop(), commonGrounds.pop())),

        dialogueLines: "[]",

        reqResponses: '2',
        responseCount: '0',
        roundData: "[]",

        disconnections: '0',
        positionRoundOrder: positions.join(','),
        commonGroundOrder: commonGrounds.join(',')
    };

    // build full game structure
    await rClient.hSet(`${GAME_PREFIX}${gameCode}`, newGame);

    await rClient.hSet(
        `${PLAYER_PREFIX}${sessionId}`,
        {
            gameCode: gameCode,
            status: 'waiting',
            disconnected: 'false'
        }
    )

    socket.join(gameCode);

    io.to(gameCode).emit('success', { 
        gameCode: gameCode, 
        ready: false 
    });
};

export const joinGame = async (data: any, socket: Socket, sessionId: string) => {
    try {
        const game: GameState = await getGame(data.gameCode) as unknown as GameState;
        await rClient.hSet(
            `${GAME_PREFIX}${data.gameCode}`, 
            {
                player2: sessionId,
                canStart: 'true'
            }
        );

        await rClient.hSet(
            `${PLAYER_PREFIX}${sessionId}`,
            {
                gameCode: data.gameCode,
                status: 'waiting',
                disconnected: 'false'
            }
        )

        socket.join(data.gameCode);

        io.to(data.gameCode).emit('success', {
            gameCode: data.gameCode,
            ready: true
        });

        setTimeout(async () => await startGame(data.gameCode), 3000);
    } catch (err) {
        console.log(err);
        socket.emit('error', { message: err.message });
    }
}

export const startGame = async (gameCode: string) => {
    const game: GameState = await getGame(gameCode);
    await startNextAction(game);
}

export const syncGameDataForPlayer = async (sessionId: string) => {
    let player = await getPlayer(sessionId);
    if (!player.gameCode) return;

    player.disconnected = 'false';
    await updatePlayer(sessionId, player);

    let game = await getGame(player.gameCode);
    if (parseInt(game.disconnections) > 0) 
    game.disconnections = parseInt(game.disconnections) - 1 + '';

    await updateGame(game.gameCode, game);

    const gameData = await buildGameData(player.gameCode);
    io.to(player['socketId']).emit('game:update', gameData);

    await syncGameData(game.gameCode);
}

export const syncGameData = async (gameCode: string) => {
    const gameData = await buildGameData(gameCode);
    io.to(gameCode).emit('game:update', gameData);
}

export const startCurrentAction = async (gameCode: string) => {
    const game = await getGame(gameCode);
    const actionHandler = getActionHandler(game.currentAction);

    if (actionHandler.init) {
        await actionHandler.init(gameCode);
    }
}