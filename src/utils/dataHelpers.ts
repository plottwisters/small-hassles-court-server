import rClient from "@config/redis";
import { PLAYER_PREFIX, GAME_PREFIX } from "@utils/keys";
import { getPlayer, getGame } from "./dataAccesors";

import { GameState, GameStateDTO } from "types/GameState";

// construct the object that will be sent to the client containing relevant portions of the game state
export const buildGameData = async (gameCode: string) => {
    try {
        const game: GameState = await getGame(gameCode);

        const player1 = await getPlayer(game.player1);
        const player2 = await getPlayer(game.player2);

        let result: GameStateDTO = {
            currentAction: game.currentAction,
            dialogueLines: game.dialogueLines,
            displayData: game.displayData,

            gameCode: game.gameCode,

            player1: player1,
            player2: player2,
            
            scene: game.scene,
            roundData: game.roundData,
            disconnections: game.disconnections
        };

        return result;
    } catch (err) {
        return err.message;
    }
}

export const setPlayerStatuses = async (game: GameState, status: string) => {
    await rClient.hSet(`${PLAYER_PREFIX}${game.player1}`, 'status', status);
    await rClient.hSet(`${PLAYER_PREFIX}${game.player2}`, 'status', status); 
}

export const getNextAction = (actionsStr): { nextAction: string, actions: string } => {
    const actionsObj = JSON.parse(actionsStr);
    const actionsList = actionsObj.queue;

    return { nextAction: actionsList.shift(), actions: JSON.stringify({ queue: actionsList }) };
}

export const endGame = async (gameCode: string) => {
    try {
        const game = await getGame(gameCode);
        await rClient.hDel(`${PLAYER_PREFIX}${game.player1}`, 'gameCode');
        await rClient.hDel(`${PLAYER_PREFIX}${game.player2}`, 'gameCode');
        await rClient.del(`${GAME_PREFIX}${gameCode}`);
    } catch (err) {
        console.log(err);
        return err.message;
    }
}

export const getShuffledArr = arr => {
    const newArr = [...arr];
    let currentIndex = newArr.length;
    let randomIndex;

    while (currentIndex !== 0) {
        randomIndex = Math.floor(Math.random() * currentIndex);
        currentIndex--;
        [newArr[currentIndex], newArr[randomIndex]] = [newArr[randomIndex], newArr[currentIndex]];
    }

    return newArr;
};