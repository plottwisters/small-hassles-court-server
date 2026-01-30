const POSITION_ACTIONS = [
    // Assumptions
    ['assumptions', 'assumptionsResponse'],
    // Devil's Advocate
    ['devilsAdvocate', 'devilsAdvocateResponse']
];

const COMMON_GROUND_ACTIONS = [
    // Perfect Scenarios
    ['perfectScenariosP1', 'perfectScenariosP2'],
    // Compromise
    ['compromiseP1', 'compromiseP2'],
    // Concessions
    ['concessionsP1', 'concessionsP2']
];

export const addRound = (position, commonGround) => {
    let actions = ['tryAgain'];
    if (position !== -1) {
        actions.push('openingStatementsReminder', ...POSITION_ACTIONS[position], 'positionFeedback');
    }
    if (commonGround !== -1) {
        actions.push(...COMMON_GROUND_ACTIONS[commonGround]);
    } else {
        actions.push(...COMMON_GROUND_ACTIONS[Math.floor(Math.random() * 3)]);
    }
    return { queue: actions };
};

export const buildActionQueue = (position, commonGround) => {
    return {
        queue: [
            'elevatorIntro',
            'elevatorEnd',
            'courtIntro',
            'openingStatements',
            'openingStatementsReminder', 
            ...POSITION_ACTIONS[position],
            'positionFeedback',
            ...COMMON_GROUND_ACTIONS[commonGround]
        ]
    };
};

export const buildEndAgreeQueue = () => {
    return {
        queue: [
            'commonGroundAgree',
            'avatarJoint',
            'finalDialogueAgree'
        ]
    }
};

export const buildEndNoAgreeQueue = () => {
    return {
        queue: [
            'noAgree',
            'avatarJoint',
            'finalDialogueNoAgree',
        ]
    }
}