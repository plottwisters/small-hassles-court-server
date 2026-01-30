enum Speakers {
    Harry = 1,
    Tapestry = 2
}

export const elevatorIntroDialogue = [
    {
        speaker: Speakers.Harry,
        line: "What do you think this is about? Click your elevator button pad to answer.",
        sceneAdvance: true,
        delay: 1,
        local: true,
        nextScene: 'elevatorSelect'
    }
];

export const courtIntroDialogue = [
    { 
        speaker: Speakers.Harry,
        line: "Yoohoo, I'm back.",
        anim: 'popup',
        delay: 1
    },
    { 
        line: "I had to take the stairs, which was a hassle.",
    },
    {
        line: "But I'm training for the Small Dragathon, so it's important to keep fit.",
        local: true,
    },
    {
        line: "On the boards, you can see what you each think this issue is about.",
    },
    {
        line: "You don't have to agree. It is okay to disagree."
    },
    {
        line: "But it is important to understand the other person's perspective. Take a seat and let's start!"
    },
    {
        line: "Oh... right, let me get your table. I just cleaned it.",
        delay: 1,
        sceneAdvance: true,
        local: true,
        nextScene: 'table'
    },
    {
        line: "Comfy? Great. Open the tapestry to begin",
        sceneAdvance: true,
        local: true,
        nextScene: 'tapestrySelect'
    }
];

export const openingStatementsEndDialogue = [
    {
        speaker: Speakers.Harry,
        line: "Oh, that does seem like a hassle.",
        delay: 1
    },
    {
        random: true,
        options: [
            "Reminds me of when I roasted a claimant accidentally. Metaphorically, of course. Mostly.",
            "Reminds me of when I lost a scale and my cousin used it as a coaster without asking.",
            "Reminds me of when I rearranged my entire pebble collection by shininess, and then tripped over it.",
            "Reminds me of when a snail moved into the Basketball Court on the second floor and refused to pay rent.",
            "Reminds me of when my cousin used my jousting lance as a toothpick.",
            "Reminds me of when the court mice staged a protest for more cheese.",
            "Reminds me of when I tried to fly to the post office but the wind kept turning me upside down.",
            "Reminds me of when I tried to hoard treasure but the coin did not fit through the door of my room.",
            "Reminds me of when everyone at book club thought I was just there as dragon image control.",
            "Reminds me of when I had to stamp my own request for more stamps.",
            "Reminds me of when I called the Big Hassles Court and the automated system kept insisting I was a bird.",
            "Reminds me of when my filing cabinet caught fire and I had to fine myself for improper fire safety compliance."
        ]
    }
];


export const positionEndDialogue = [
    {
        speaker: Speakers.Harry,
        line: "Getting on the same page can be tricky, but let's try.",
        sceneAdvance: true,
        local: true,
        nextScene: 'tapestrySelect',
        delay: 2
    }
];

export const commonGroundAgreeDialogue = [
    {
        speaker: Speakers.Harry,
        random: true,
        options: [
            "Getting on the same page can be tricky, but let's try.", 
            "Looks like you have a better idea of where you stand. Let’s see if we can find some common ground."
        ],
        sceneAdvance: true,
        local: true,
        nextScene: 'tapestrySelect',
        delay: 2
    }
];

export const finalAgreeDialogue = [
    {
        speaker: Speakers.Harry,
        line: "Remember that agreements can be changed, this is just a starting point. Nice work!",
        sceneAdvance: true,
        local: true,
        nextScene: 'menuSelect'
    }
];

export const tryAgainDialogue = [
    {
        speaker: Speakers.Harry,
        line: "Let's try understanding each other's position again.",
        sceneAdvance: true,
        local: true,
        nextScene: 'courtTryAgain',
        background: 'court'
    }
];

export const noAgreeDialogue = [
    {
        speaker: Speakers.Harry,
        line: "Let's try understanding each other's position again.",
        sceneAdvance: true,
        local: true,
        nextScene: 'courtNoAgree',
        background: 'court'
    }
];

export const finalNoAgreeDialogue = [
    {
        speaker: Speakers.Harry,
        line: "Come back any time, the Small Hassles Court is always open for you.",
        sceneAdvance: true,
        local: true,
        nextScene: 'menuSelect'
    }
];