// NOTE: all types of properties are 'string' because of the way Redis stores data
// Some values, like canStart and responseCount, should actually be Booleans and numbers respectively
// But will need to be converted in other logic to be handled properly

import { Player } from "./Player"

export interface GameStateDTO {
    currentAction: string,
    dialogueLines?: string,
    displayData?: string,

    gameCode: string,

    player1: Player,
    player2: Player,
    scene: string,

    roundData: string,
    disconnections: string,

}

export type GameState = Omit<Omit<GameStateDTO, 'player1'>, 'player2'> & {
    actions: string,

    responseCount: string,
    reqResponses: string,

    player1: string,
    player2: string,

    positionRoundOrder: string,
    commonGroundOrder: string
}