import rClient from "@config/redis";
import { PLAYER_PREFIX, GAME_PREFIX } from "@utils/keys";

import { GameState } from "types/GameState";
import { Player } from "types/Player";

export const getGame = async (gameCode: string): Promise<GameState> => {
    const game = await rClient.hGetAll(`${GAME_PREFIX}${gameCode}`);
    const gameFound = Object.keys(game).length > 0;

    if (!gameFound) {
        throw new Error('There are no active games with that game code!');
    }

    return game as unknown as GameState;
}

export const getPlayer = async (playerId: string): Promise<Player> => {
    const player = await rClient.hGetAll(`${PLAYER_PREFIX}${playerId}`);
    const playerFound = Object.keys(player).length > 0;

    if (!playerFound) {
        throw new Error('You are not part of an active game. Start a new game to play!');
    }

    return player as unknown as Player;
}

export const getGameByPlayer = async (playerId: string) => {
    const player = await getPlayer(playerId);
    const game = await getGame(player['gameCode']);

    return { game, player };
}

export const updatePlayer = async (playerId: string, data: Player): Promise<void> => {
    await rClient.hSet(`${PLAYER_PREFIX}${playerId}`, data as unknown as { [x: string]: string });
}

export const updateGame = async (gameCode: string, data: GameState): Promise<void> => {
    await rClient.hSet(`${GAME_PREFIX}${gameCode}`, data as unknown as { [x: string]: string });
}

export const deleteGame = async (gameCode: string): Promise<void> => {
    await rClient.del(`${GAME_PREFIX}${gameCode}`);
}