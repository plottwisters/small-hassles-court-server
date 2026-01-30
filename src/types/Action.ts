export interface Action {
    init?: (gameCode: string) => void,
    handleInput?: (playerId: string, input: any) => void,
    onEnd?: (gameCode: string) => void,

    dialogueLines?: { speaker: string, text: string}[],
}