import { syncGameData } from "@app/Game";
import { GameState } from "types/GameState";
import { getNextAction, setPlayerStatuses, endGame } from "./dataHelpers";
import { getActionHandler } from "@app/Actions";
import { updateGame, getGame, deleteGame } from "./dataAccesors";
import io from "@config/sockets";

export const startNextAction = async (game: GameState) => {

    let gameData = game;

    const prevActionHandler = getActionHandler(gameData.currentAction);
    if (prevActionHandler.onEnd) {
        await prevActionHandler.onEnd(gameData.gameCode);
        gameData = await getGame(gameData.gameCode);
    }

    const { nextAction, actions } = getNextAction(gameData.actions);
    gameData.currentAction = nextAction;
    gameData.actions = actions;
    gameData.responseCount = '0';
    await updateGame(gameData.gameCode, gameData);

    await setPlayerStatuses(gameData, 'idle');

    const actionHandler = getActionHandler(nextAction);
    if (actionHandler.init) {
        await actionHandler.init(gameData.gameCode);
        gameData = await getGame(gameData.gameCode);
    }
    
    await syncGameData(gameData.gameCode);

    if (nextAction.startsWith('final')) {
        await endGame(gameData.gameCode);

        io.to(gameData.gameCode).emit('gameEnd');
        io.in(gameData.gameCode).socketsLeave(gameData.gameCode);
    }
}