require("dotenv").config();

const express = require("express");
const { MongoClient } = require("mongodb");

const app = express();

const PORT = process.env.PORT || 3000;

// ==========================================
// MONGODB
// ==========================================

const client = new MongoClient(process.env.MONGODB_URI);

let gamesCollection;

// ==========================================
// CORS
// ==========================================

app.use((req, res, next) => {
    res.header("Access-Control-Allow-Origin", "*");
    res.header(
        "Access-Control-Allow-Methods",
        "GET,POST,PUT,DELETE,OPTIONS"
    );
    res.header(
        "Access-Control-Allow-Headers",
        "Content-Type"
    );

    if (req.method === "OPTIONS") {
        return res.sendStatus(200);
    }

    next();
});

// ==========================================
// ALLOW JSON DATA
// ==========================================

app.use(express.json());

// ==========================================
// HOME ROUTE
// ==========================================

app.get("/", (req, res) => {
    res.send("VISH GAME BACKEND IS RUNNING!");
});

// ==========================================
// TEST API
// ==========================================

app.get("/api/game", (req, res) => {
    res.json({
        game: "VISH GAME",
        status: "ready",
        message: "Game API is working!"
    });
});

// ==========================================
// GENERATE GAME ID
// ==========================================

function generateGameId() {
    const characters =
        "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

    let randomPart = "";

    for (let i = 0; i < 4; i++) {
        const randomIndex =
            Math.floor(Math.random() * characters.length);

        randomPart += characters[randomIndex];
    }

    return "VISH-" + randomPart;
}

// ==========================================
// CREATE GAME
// ==========================================

app.post("/api/game/create", async (req, res) => {

    try {

        const playerName = req.body.playerName;

        if (!playerName) {
            return res.status(400).json({
                message: "Player name is required."
            });
        }

        const gameId = generateGameId();

        const game = {
            gameId: gameId,

            player1: {
                name: playerName,
                secretNumber: null
            },

            player2: null,

            status: "waiting",

            currentPlayer: "player1",

            player1Moves: 0,
            player2Moves: 0,

            firstFoundPlayer: null,
            firstFoundMoves: null
        };

        await gamesCollection.insertOne(game);

        res.json({
            message: "Game created successfully!",
            gameId: gameId,
            player: playerName,
            status: "waiting"
        });

    } catch (error) {

        console.error("Create game error:", error);

        res.status(500).json({
            message: "Failed to create game."
        });
    }
});

// ==========================================
// JOIN GAME
// ==========================================

app.post("/api/game/join", async (req, res) => {

    try {

        const gameId = req.body.gameId;
        const playerName = req.body.playerName;

        if (!gameId || !playerName) {
            return res.status(400).json({
                message:
                    "Game ID and player name are required."
            });
        }

        const game = await gamesCollection.findOne({
            gameId: gameId
        });

        if (!game) {
            return res.status(404).json({
                message: "Game not found."
            });
        }

        if (game.player2 !== null) {
            return res.status(400).json({
                message: "Game is already full."
            });
        }

        await gamesCollection.updateOne(
            { gameId: gameId },
            {
                $set: {
                    player2: {
                        name: playerName,
                        secretNumber: null
                    },

                    status: "ready"
                }
            }
        );

        res.json({
            message:
                "Player 2 joined successfully!",
            gameId: gameId,
            player: playerName,
            status: "ready"
        });

    } catch (error) {

        console.error("Join game error:", error);

        res.status(500).json({
            message: "Failed to join game."
        });
    }
});

// ==========================================
// SET SECRET NUMBER
// ==========================================

app.post("/api/game/secret", async (req, res) => {

    try {

        const gameId = req.body.gameId;
        const player = req.body.player;
        const secretNumber = req.body.secretNumber;

        if (
            !gameId ||
            !player ||
            secretNumber === undefined
        ) {
            return res.status(400).json({
                message:
                    "Game ID, player and secret number are required."
            });
        }

        const game = await gamesCollection.findOne({
            gameId: gameId
        });

        if (!game) {
            return res.status(404).json({
                message: "Game not found."
            });
        }

        // CHECK SECRET NUMBER

        if (
            !Number.isInteger(secretNumber) ||
            secretNumber < 1 ||
            secretNumber > 100
        ) {
            return res.status(400).json({
                message:
                    "Secret number must be between 1 and 100."
            });
        }

        // PLAYER 1

        if (player === "player1") {

            await gamesCollection.updateOne(
                { gameId: gameId },
                {
                    $set: {
                        "player1.secretNumber":
                            secretNumber
                    }
                }
            );
        }

        // PLAYER 2

        else if (player === "player2") {

            if (game.player2 === null) {
                return res.status(400).json({
                    message:
                        "Player 2 has not joined the game."
                });
            }

            await gamesCollection.updateOne(
                { gameId: gameId },
                {
                    $set: {
                        "player2.secretNumber":
                            secretNumber
                    }
                }
            );
        }

        // INVALID PLAYER

        else {

            return res.status(400).json({
                message:
                    "Player must be player1 or player2."
            });
        }

        // GET UPDATED GAME

        const updatedGame =
            await gamesCollection.findOne({
                gameId: gameId
            });

        const player1Ready =
            updatedGame.player1.secretNumber !== null;

        const player2Ready =
            updatedGame.player2 !== null &&
            updatedGame.player2.secretNumber !== null;

        // BOTH PLAYERS READY

        if (player1Ready && player2Ready) {

            await gamesCollection.updateOne(
                { gameId: gameId },
                {
                    $set: {
                        status: "started"
                    }
                }
            );
        }

        const finalGame =
            await gamesCollection.findOne({
                gameId: gameId
            });

        res.json({
            message:
                "Secret number locked successfully!",

            gameId: gameId,

            player: player,

            status: finalGame.status
        });

    } catch (error) {

        console.error("Secret number error:", error);

        res.status(500).json({
            message:
                "Failed to save secret number."
        });
    }
});

// ==========================================
// GET GAME STATUS
// ==========================================

app.get("/api/game/:gameId", async (req, res) => {

    try {

        const gameId = req.params.gameId;

        const game =
            await gamesCollection.findOne({
                gameId: gameId
            });

        if (!game) {
            return res.status(404).json({
                message: "Game not found."
            });
        }

        res.json({
            gameId: gameId,

            player1: {
                name: game.player1.name,

                secretLocked:
                    game.player1.secretNumber !== null
            },

            player2: game.player2
                ? {
                    name: game.player2.name,

                    secretLocked:
                        game.player2.secretNumber !== null
                }
                : null,

            status: game.status,

            currentPlayer:
                game.currentPlayer,

            player1Moves:
                game.player1Moves,

            player2Moves:
                game.player2Moves,

            firstFoundPlayer:
                game.firstFoundPlayer,

            firstFoundMoves:
                game.firstFoundMoves
        });

    } catch (error) {

        console.error("Get game error:", error);

        res.status(500).json({
            message: "Failed to get game."
        });
    }
});

// ==========================================
// MAKE A GUESS
// ==========================================

app.post("/api/game/guess", async (req, res) => {

    try {

        const gameId = req.body.gameId;
        const player = req.body.player;
        const guess = req.body.guess;

        // CHECK REQUIRED DATA

        if (
            !gameId ||
            !player ||
            guess === undefined
        ) {
            return res.status(400).json({
                message:
                    "Game ID, player and guess are required."
            });
        }

        // GET GAME

        const game =
            await gamesCollection.findOne({
                gameId: gameId
            });

        // CHECK GAME

        if (!game) {
            return res.status(404).json({
                message: "Game not found."
            });
        }

        // CHECK GAME STATUS

        if (
            game.status !== "started" &&
            game.status !== "waiting_for_opponent"
        ) {
            return res.status(400).json({
                message:
                    "Game is not accepting guesses."
            });
        }

        // CHECK PLAYER

        if (
            player !== "player1" &&
            player !== "player2"
        ) {
            return res.status(400).json({
                message:
                    "Player must be player1 or player2."
            });
        }

        // CHECK TURN

        if (game.currentPlayer !== player) {
            return res.status(400).json({
                message:
                    `It is ${game.currentPlayer}'s turn.`
            });
        }

        // CHECK GUESS

        if (
            !Number.isInteger(guess) ||
            guess < 1 ||
            guess > 100
        ) {
            return res.status(400).json({
                message:
                    "Guess must be between 1 and 100."
            });
        }

        // INCREASE MOVE COUNT

        let newMoves;

        if (player === "player1") {

            newMoves =
                game.player1Moves + 1;

            await gamesCollection.updateOne(
                { gameId: gameId },
                {
                    $set: {
                        player1Moves: newMoves
                    }
                }
            );

        } else {

            newMoves =
                game.player2Moves + 1;

            await gamesCollection.updateOne(
                { gameId: gameId },
                {
                    $set: {
                        player2Moves: newMoves
                    }
                }
            );
        }

        // GET UPDATED GAME

        const updatedGame =
            await gamesCollection.findOne({
                gameId: gameId
            });

        // GET OPPONENT SECRET

        let secretNumber;

        if (player === "player1") {

            secretNumber =
                updatedGame.player2.secretNumber;

        } else {

            secretNumber =
                updatedGame.player1.secretNumber;
        }

        // CALCULATE DIFFERENCE

        const difference =
            Math.abs(
                guess - secretNumber
            );

        // DETERMINE RESULT

        let result;

        if (guess === secretNumber) {

            result = "FOUND";

        }

        else if (guess < secretNumber) {

            if (difference > 10) {

                result = "TOO LESS";

            }

            else {

                result = "LESS";

            }

        }

        else {

            if (difference > 10) {

                result = "TOO MORE";

            }

            else {

                result = "MORE";

            }

        }

        // ======================================
        // PLAYER FOUND THE NUMBER
        // ======================================

        if (result === "FOUND") {

            // FIRST PLAYER TO FIND

            if (updatedGame.firstFoundPlayer === null) {

                const firstFoundMoves =
                    player === "player1"
                        ? updatedGame.player1Moves
                        : updatedGame.player2Moves;

                const nextPlayer =
                    player === "player1"
                        ? "player2"
                        : "player1";

                await gamesCollection.updateOne(
                    { gameId: gameId },
                    {
                        $set: {
                            firstFoundPlayer:
                                player,

                            firstFoundMoves:
                                firstFoundMoves,

                            status:
                                "waiting_for_opponent",

                            currentPlayer:
                                nextPlayer
                        }
                    }
                );

                return res.json({

                    message:
                        "Number found! Opponent gets their moves.",

                    gameId: gameId,

                    player: player,

                    guess: guess,

                    result: result,

                    moves:
                        firstFoundMoves,

                    nextPlayer:
                        nextPlayer,

                    maximumMoves:
                        firstFoundMoves,

                    status:
                        "waiting_for_opponent"
                });
            }

            // SECOND PLAYER ALSO FOUND

            else {

                const firstPlayer =
                    updatedGame.firstFoundPlayer;

                const firstPlayerMoves =
                    updatedGame.firstFoundMoves;

                const secondPlayerMoves =
                    player === "player1"
                        ? updatedGame.player1Moves
                        : updatedGame.player2Moves;

                let winner;

                let finalStatus;

                if (
                    secondPlayerMoves <
                    firstPlayerMoves
                ) {

                    winner = player;

                    finalStatus =
                        "finished";

                }

                else if (
                    secondPlayerMoves >
                    firstPlayerMoves
                ) {

                    winner =
                        firstPlayer;

                    finalStatus =
                        "finished";

                }

                else {

                    winner = "draw";

                    finalStatus = "draw";
                }

                await gamesCollection.updateOne(
                    { gameId: gameId },
                    {
                        $set: {
                            status:
                                finalStatus
                        }
                    }
                );

                return res.json({

                    message:
                        winner === "draw"
                            ? "Both players found the number in equal moves."
                            : "Both players found the number.",

                    gameId: gameId,

                    player: player,

                    guess: guess,

                    result: result,

                    moves:
                        secondPlayerMoves,

                    firstPlayer:
                        firstPlayer,

                    firstPlayerMoves:
                        firstPlayerMoves,

                    secondPlayerMoves:
                        secondPlayerMoves,

                    winner:
                        winner,

                    status:
                        finalStatus
                });
            }
        }

        // ======================================
        // CHECK OPPONENT MOVE LIMIT
        // ======================================

        const currentGame =
            await gamesCollection.findOne({
                gameId: gameId
            });

        if (
            currentGame.firstFoundPlayer !== null
        ) {

            const currentMoves =
                player === "player1"
                    ? currentGame.player1Moves
                    : currentGame.player2Moves;

            if (
                currentMoves >=
                currentGame.firstFoundMoves
            ) {

                await gamesCollection.updateOne(
                    { gameId: gameId },
                    {
                        $set: {
                            status: "finished"
                        }
                    }
                );

                return res.json({

                    message:
                        "Maximum moves reached.",

                    gameId: gameId,

                    player: player,

                    guess: guess,

                    result: result,

                    moves:
                        currentMoves,

                    winner:
                        currentGame.firstFoundPlayer,

                    status:
                        "finished"
                });
            }
        }

        // ======================================
        // SWITCH TURN
        // ======================================

        const nextPlayer =
            player === "player1"
                ? "player2"
                : "player1";

        await gamesCollection.updateOne(
            { gameId: gameId },
            {
                $set: {
                    currentPlayer:
                        nextPlayer
                }
            }
        );

        // ======================================
        // SEND RESULT
        // ======================================

        const finalGame =
            await gamesCollection.findOne({
                gameId: gameId
            });

        res.json({

            message:
                "Guess processed.",

            gameId:
                gameId,

            player:
                player,

            guess:
                guess,

            result:
                result,

            moves:
                player === "player1"
                    ? finalGame.player1Moves
                    : finalGame.player2Moves,

            nextPlayer:
                finalGame.currentPlayer,

            status:
                finalGame.status
        });

    } catch (error) {

        console.error("Guess error:", error);

        res.status(500).json({
            message:
                "Failed to process guess."
        });
    }
});

// ==========================================
// GAME HISTORY
// ==========================================

app.get("/api/games", async (req, res) => {

    try {

        const games = await gamesCollection
            .find({})
            .sort({ _id: -1 })
            .toArray();

        res.json(games);

    } catch (error) {

        console.error(
            "Error fetching games:",
            error
        );

        res.status(500).json({
            message:
                "Failed to fetch game history."
        });
    }
});

// ==========================================
// CONNECT TO MONGODB AND START SERVER
// ==========================================

async function startServer() {

    try {

        await client.connect();

        const database =
            client.db("VISHGAME");

        gamesCollection =
            database.collection("games");

        console.log(
            "Connected to MongoDB successfully!"
        );

        // RENDER SERVER
        app.listen(PORT, "0.0.0.0", () => {

            console.log(
                `Server running on port ${PORT}`
            );

        });

    } catch (error) {

        console.error(
            "MongoDB connection failed:",
            error
        );

    }
}

startServer();