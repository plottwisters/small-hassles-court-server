import { getGame, getPlayer, updatePlayer, updateGame, getGameByPlayer, deleteGame } from "@utils/dataAccesors";
import { startNextAction } from "@utils/gameHelper";
import * as lines from "game_data/DialogueLines";
import { setPriority } from "os";
import { Action } from "types/Action";
import { endGame } from "@utils/dataHelpers";
import io from "@config/sockets";
import { addRound, buildEndAgreeQueue, buildEndNoAgreeQueue } from "game_data/ActionQueue";
import { setPlayerStatuses } from "@utils/dataHelpers";

const setScene = (scene, dialogue = []) => async (gameCode) => {
    const game = await getGame(gameCode);
    game.scene = scene;
    game.dialogueLines = JSON.stringify(dialogue);
    await updateGame(gameCode, game);
};

const setDialogue = (dialoge) => async (gameCode) => {
    const game = await getGame(gameCode);
    game.dialogueLines = JSON.stringify(dialoge);
    await updateGame(gameCode, game);
}

const buildRound = (roundData) => async (gameCode) => {
    const game = await getGame(gameCode);
    game.scene = 'tapestry';
    game.dialogueLines = '[]';
    game.reqResponses = '2';

    const rounds = JSON.parse(game.roundData);

    rounds.push(roundData);

    game.roundData = JSON.stringify(rounds);
    await updateGame(game.gameCode, game); 
};

const handleRoundInput = async (playerId, input) => {
    const { game } = await getGameByPlayer(playerId);
    const rounds = JSON.parse(game.roundData);
    const currentRound = rounds[rounds.length - 1];

    currentRound.responses.push({
        step: currentRound.stepCount,
        player: playerId,
        content: input,
    });

    game.roundData = JSON.stringify(rounds);
    await updateGame(game.gameCode, game);
};

const handleCommonGroundInput = (amendRound) => async (playerId, input) => {
    await handleRoundInput(playerId, input);
    const { game } = await getGameByPlayer(playerId);

    let actions = JSON.parse(game.actions);

    console.log(input);

    if (input.action === 'Amend') {
        actions.queue.unshift(amendRound);
        game.actions = JSON.stringify(actions);
    } else if (input.action) {
        // set current round as inactive
        const rounds = JSON.parse(game.roundData);
        const currentRound = rounds[rounds.length - 1];

        currentRound.isActive = false;

        game.roundData = JSON.stringify(rounds);
    }

    if (input.action === 'Agree') {
        actions = buildEndAgreeQueue();
        game.actions = JSON.stringify(actions);
    }

    if (input.action === 'Try Something Else') {
        let positions = game.positionRoundOrder.split(',');
        let commons = game.commonGroundOrder.split(',');

        let nextPosition = positions.shift();
        let nextCommon = commons.shift();

        if (nextPosition === "") {
            nextPosition = '-1';
        }

        if (nextCommon === "") {
            nextCommon = '-1';
        }

        game.actions = JSON.stringify(addRound(parseInt(nextPosition), parseInt(nextCommon)));
        game.positionRoundOrder = positions.join(',');
        game.commonGroundOrder = commons.join(',');

    }

    if (input.action === 'No Agreement') {
        actions = buildEndNoAgreeQueue();
        game.actions = JSON.stringify(actions);
    }

    await updateGame(game.gameCode, game); 

};

const endRound = async (gameCode) => {
    const game = await getGame(gameCode);
    const rounds = JSON.parse(game.roundData);
    const currentRound = rounds[rounds.length - 1];

    currentRound.isActive = false;

    game.roundData = JSON.stringify(rounds);
    await updateGame(game.gameCode, game);
};

const actions: { [x: string]: Action } = {
    'start': {},
    'elevatorIntro': {
        init: setScene('elevator', lines.elevatorIntroDialogue),
        handleInput: async (playerId, input) => {
            const player = await getPlayer(playerId);
            player.tags = JSON.stringify(input);
            await updatePlayer(playerId, player);
        }
    },
    'elevatorEnd': {
        init: async (gameCode) => {
            const game = await getGame(gameCode);
            game.dialogueLines = '[]';
            await updateGame(gameCode, game);
            setTimeout(() => startNextAction(game), 1000);
        }
    },
    'courtIntro': {
        init: setScene('court', lines.courtIntroDialogue)
    },
    'tapestrySelect': {
        init: async (gameCode) => {
            const game = await getGame(gameCode);
            game.dialogueLines = '[]';
            await updateGame(gameCode, game);
        }
    },
    'openingStatements': {
        init: buildRound({
            roundName: "Opening Statements",
            prompt: "State what you think the issue is in one sentence. Your perspective will be visible to the other player.",
            actionType: ['response', 'response'],
            responses: [],
            isActive: true,
            stepCount: 0
        }),
        handleInput: handleRoundInput,
        onEnd: endRound
    },

    'openingStatementsReminder': {
        init: setDialogue(lines.openingStatementsEndDialogue)
    },

    // POSITION ROUNDS

    'assumptions': {
        init: buildRound({
            //badge: 'crossEx.png',
            roundName: "Assumptions",
            prompt: "Read their perspective carefully. Do you think they have made any assumptions or judgments?",

            display: 'otherPlayerInitialResponse',
            actionType: ['actionWithInput', 'actionWithInput'],
            actionOptions: ['Yes', 'No'],
            followUpPrompts: ['What assumptions or judgments do you think have been made?', 'Do you have anything else you want to say in response?'],

            responses: [],
            isActive: true,
            stepCount: 0
        }),
        handleInput: handleRoundInput,
    },
    'assumptionsResponse': {
        init: async (gameCode) => {
            const game = await getGame(gameCode);
            const rounds = JSON.parse(game.roundData);
            const currentRound = rounds[rounds.length - 1];

            currentRound.display = 'otherPlayerLastResponse';

            currentRound.prompt = '[other] [result] you made assumptions or judgments. This is their perspective below.'
            currentRound.actionOptions = ['Send Good Vibes', 'Say I\'m Sorry'];
            currentRound.actionType = ['action', 'action'];
            currentRound.stepCount = 1;
            
            game.roundData = JSON.stringify(rounds);
            await updateGame(game.gameCode, game);
        },
        handleInput: handleRoundInput,
        onEnd: endRound
    },

    'devilsAdvocate': {
        init: buildRound({
            //badge: 'crossEx.png',
            roundName: "Devil's Advocate",
            prompt: "Look at your own statement. What flaws can you see in your own argument?",

            display: 'ownInitialResponse',
            actionType: ['response', 'response'],

            responses: [],
            isActive: true,
            stepCount: 0
        }),
        handleInput: handleRoundInput,
    },
    'devilsAdvocateResponse': {
        init: async (gameCode) => {
            const game = await getGame(gameCode);
            const rounds = JSON.parse(game.roundData);
            const currentRound = rounds[rounds.length - 1];

            currentRound.display = 'otherPlayerLastResponse';

            currentRound.prompt = '[other] also reflected on their own statement below.'
            currentRound.actionOptions = ['Send Good Vibes', 'Say I\'m Sorry'];
            currentRound.actionType = ['action', 'action'];
            currentRound.stepCount = 1;
            
            game.roundData = JSON.stringify(rounds);
            await updateGame(game.gameCode, game);
        },
        handleInput: handleRoundInput,
        onEnd: endRound
    },

    'positionFeedback': {
        init: setScene('court', lines.positionEndDialogue)
    },

    // COMMON GROUNDS ROUNDS

    'perfectScenariosP1': {
        init: async (gameCode) => {
            // check if current round is already perfect scenarios, if so just update, if not create new
            let game = await getGame(gameCode);
            const rounds = JSON.parse(game.roundData);
            const currentRound = rounds[rounds.length - 1];

            if (currentRound.roundName !== 'Perfect Scenarios') {
                await buildRound({
                    badge: 'perfScenarios.png',
                    roundName: 'Perfect Scenarios',
                    prompt: 'Knowing both of your positions now, what is your ideal alternative scenario to the described issue?',
                    
                    actionType: ['adlib', 'wait'],
                    actionAdlib: ['I would like', '[this to happen]', 'so that you can', '[activity or feeling]', 'and I can', '[activity or feeling]', '.'],

                    responses: [],
                    isActive: true,
                    stepCount: 0
                })(gameCode);
                game = await getGame(gameCode);
            } else {
                currentRound.prompt = 'Read carefully [other]\'s perfect scenario below.';
                currentRound.actionType = ['adlibWithAction', 'wait'];
                currentRound.stepCount++;
                game.roundData = JSON.stringify(rounds);
            }

            game.reqResponses = '1';
            game.responseCount = '0';
            await updateGame(gameCode, game);
        },
        handleInput: handleCommonGroundInput('perfectScenariosP2'),
    },

    'perfectScenariosP2': {
        init: async (gameCode) => {
            const game = await getGame(gameCode);
            const rounds = JSON.parse(game.roundData);
            const currentRound = rounds[rounds.length - 1];

            if (currentRound.stepCount === 0) {
                currentRound.prompt = 'Read carefully [other]\'s perfect scenario below.';
                currentRound.actionOptions = ['Amend', 'Agree', 'Try Something Else', 'No Agreement'];
            }

            currentRound.actionType = ['wait', 'adlibWithAction'];
            currentRound.stepCount++;

            game.roundData = JSON.stringify(rounds);
            game.responseCount = '0';
            await updateGame(game.gameCode, game);
        },
        handleInput: handleCommonGroundInput('perfectScenariosP1')
    },

    'compromiseP1': {
        init: async (gameCode) => {
            let game = await getGame(gameCode);
            const rounds = JSON.parse(game.roundData);
            const currentRound = rounds[rounds.length - 1];

            if (currentRound.roundName !== 'Compromise') {
                await buildRound({
                    //badge: 'perfScenarios.png',
                    roundName: 'Compromise',
                    prompt: 'Knowing both of your positions now, do you see a possible compromise?',
                    
                    actionType: ['adlib', 'wait'],
                    actionAdlib: ['What if I', '[do activity]', ', you', '[do activity]', ', and we both get', '[shared outcome]', '?'],

                    responses: [],
                    isActive: true,
                    stepCount: 0
                })(gameCode);
                game = await getGame(gameCode);
            } else {
                currentRound.prompt = 'Read carefully [other]\'s compromise below.';
                currentRound.actionType = ['adlibWithAction', 'wait'];
                currentRound.stepCount++;
                game.roundData = JSON.stringify(rounds);
            }

            game.reqResponses = '1';
            game.responseCount = '0';
            await updateGame(gameCode, game);
        },
        handleInput: handleCommonGroundInput('compromiseP2')
    },

    'compromiseP2': {
        init: async (gameCode) => {
            const game = await getGame(gameCode);
            const rounds = JSON.parse(game.roundData);
            const currentRound = rounds[rounds.length - 1];

            if (currentRound.stepCount === 0) {
                currentRound.prompt = 'Read carefully [other]\'s compromise below.';
                currentRound.actionOptions = ['Amend', 'Agree', 'Try Something Else', 'No Agreement'];
            }

            currentRound.actionType = ['wait', 'adlibWithAction'];
            currentRound.stepCount++;

            game.roundData = JSON.stringify(rounds);
            game.responseCount = '0';
            await updateGame(game.gameCode, game);
        },
        handleInput: handleCommonGroundInput('compromiseP1')
    },

    'concessionsP1': {
        init: async (gameCode) => {
            let game = await getGame(gameCode);
            const rounds = JSON.parse(game.roundData);
            const currentRound = rounds[rounds.length - 1];

            if (currentRound.roundName !== 'Concessions') {
                await buildRound({
                    //badge: 'perfScenarios.png',
                    roundName: 'Concessions',
                    prompt: 'Knowing both of your positions now, what are some concessions both of you could make?',
                    
                    actionType: ['adlib', 'wait'],
                    actionAdlib: ['I think you could concede', '[some ask or activity]', '. I think I could concede ', '[some ask or activity]' , '.'],

                    responses: [],
                    isActive: true,
                    stepCount: 0
                })(gameCode);
                game = await getGame(gameCode);
            } else {
                currentRound.prompt = 'Read carefully [other]\'s concessions below.';
                currentRound.actionType = ['adlibWithAction', 'wait'];
                currentRound.stepCount++;
                game.roundData = JSON.stringify(rounds);
            }

            game.reqResponses = '1';
            game.responseCount = '0';
            await updateGame(gameCode, game);
        },
        handleInput: handleCommonGroundInput('concessionsP2')
    },

    'concessionsP2': {
        init: async (gameCode) => {
            const game = await getGame(gameCode);
            const rounds = JSON.parse(game.roundData);
            const currentRound = rounds[rounds.length - 1];

            if (currentRound.stepCount === 0) {
                currentRound.prompt = 'Read carefully [other]\'s concessions below.';
                currentRound.actionOptions = ['Amend', 'Agree', 'Try Something Else', 'No Agreement'];
            }

            currentRound.actionType = ['wait', 'adlibWithAction'];
            currentRound.stepCount++;

            game.roundData = JSON.stringify(rounds);
            game.responseCount = '0';
            await updateGame(game.gameCode, game);
        },
        handleInput:handleCommonGroundInput('concessionsP1')
    },

    'commonGroundAgree': {
        init: async (gameCode) => {
            const game = await getGame(gameCode);

            game.reqResponses = '2';
            game.responseCount = '0';
            await updateGame(game.gameCode, game);
        }
    },

    'avatarJoint': {
        init: setScene('foyer'),
        handleInput: async (playerId, input) => {
            const player = await getPlayer(playerId);
            player.avatar = input.toString();
            await updatePlayer(playerId, player);
        }
    },

    'finalDialogueAgree': {
        init: setDialogue(lines.finalAgreeDialogue)
    },

    'tryAgain': {
        init: async (gameCode) => {
            const game = await getGame(gameCode);

            game.reqResponses = '2';
            game.responseCount = '0';
            game.dialogueLines = JSON.stringify(lines.tryAgainDialogue);
            await updateGame(game.gameCode, game);
        }
    },

    'noAgree': {
        init: async (gameCode) => {
            const game = await getGame(gameCode);

            game.reqResponses = '2';
            game.responseCount = '0';
            game.dialogueLines = JSON.stringify(lines.noAgreeDialogue);
            await updateGame(game.gameCode, game);
        }
    },

    'commonGroundAgreeEnd': {
        init: setScene('court', lines.commonGroundAgreeDialogue)
    },

    'finalDialogueNoAgree': {
        init: setDialogue(lines.finalNoAgreeDialogue)
    }
};

export const getActionHandler = (actionName: string) => {
    return actions[actionName];
};