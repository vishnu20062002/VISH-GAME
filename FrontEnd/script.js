const API_URL = "https://vish-game-1.onrender.com";

let gameId = null;

let player1Secret = null;
let player2Secret = null;

let setupPlayer = 1;
let currentPlayer = 1;

let player1Moves = 0;
let player2Moves = 0;

let player1Found = false;
let player2Found = false;


// ==========================================
// CREATE GAME
// ==========================================

async function createGame() {

    try {

        const response = await fetch(
            `${API_URL}/api/game/create`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    playerName: "Vishnu"
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.message || "Could not create game."
            );
        }

        gameId = data.gameId;

        console.log("Game created:", gameId);
        console.log(
            "Use this Game ID for the backend test:",
            gameId
        );


        // Automatically join Player 2
        const joinResponse = await fetch(
            `${API_URL}/api/game/join`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    gameId: gameId,
                    playerName: "Player 2"
                })
            }
        );

        const joinData = await joinResponse.json();

        if (!joinResponse.ok) {

            throw new Error(
                joinData.message ||
                "Could not join Player 2."
            );

        }

        console.log(
            "Player 2 joined:",
            gameId
        );

        return true;

    }

    catch (error) {

        console.error(
            "Game creation failed:",
            error
        );

        alert(
            "Could not connect to the VISH GAME backend. Make sure server.js is running."
        );

        return false;
    }
}


// ==========================================
// STRICT NUMBER INPUT
// ==========================================

function restrictNumberInput(input) {

    input.addEventListener(
        "keydown",
        function (event) {

            const allowedKeys = [
                "Backspace",
                "Delete",
                "ArrowLeft",
                "ArrowRight",
                "ArrowUp",
                "ArrowDown",
                "Tab"
            ];

            if (allowedKeys.includes(event.key)) {
                return;
            }


            // Only digits
            if (!/^[0-9]$/.test(event.key)) {

                event.preventDefault();

                return;
            }


            const start =
                input.selectionStart;

            const end =
                input.selectionEnd;


            const nextValue =
                input.value.slice(0, start) +
                event.key +
                input.value.slice(end);


            // Maximum 3 digits
            if (nextValue.length > 3) {

                event.preventDefault();

                return;
            }


            // Maximum value 100
            if (Number(nextValue) > 100) {

                event.preventDefault();

                return;
            }

        }
    );


    input.addEventListener(
        "input",
        function () {

            let value = this.value;


            // Remove non-digits
            value =
                value.replace(/[^0-9]/g, "");


            // Maximum 3 digits
            value =
                value.substring(0, 3);


            // Maximum 100
            if (
                value !== "" &&
                Number(value) > 100
            ) {

                value = "100";

            }


            this.value = value;

        }
    );


    input.addEventListener(
        "paste",
        function (event) {

            event.preventDefault();


            const pastedText =
                (
                    event.clipboardData ||
                    window.clipboardData
                ).getData("text");


            let pastedValue =
                pastedText.replace(
                    /[^0-9]/g,
                    ""
                );


            pastedValue =
                pastedValue.substring(0, 3);


            if (
                pastedValue !== "" &&
                Number(pastedValue) > 100
            ) {

                pastedValue = "100";

            }


            const start =
                this.selectionStart;

            const end =
                this.selectionEnd;


            let newValue =
                this.value.slice(0, start) +
                pastedValue +
                this.value.slice(end);


            newValue =
                newValue
                    .replace(/[^0-9]/g, "")
                    .substring(0, 3);


            if (
                newValue !== "" &&
                Number(newValue) > 100
            ) {

                newValue = "100";

            }


            this.value = newValue;

        }
    );
}


// ==========================================
// APPLY NUMBER RESTRICTION
// ==========================================

restrictNumberInput(
    document.getElementById("secretInput")
);

restrictNumberInput(
    document.getElementById("guessInput")
);


// ==========================================
// START VISH GAME
// ==========================================

async function startVishGame() {

    const gameCreated =
        await createGame();


    if (!gameCreated) {

        return;

    }


    const startScreen =
        document.getElementById("startScreen");

    const mainApp =
        document.getElementById("mainApp");


    startScreen.style.transition =
        "opacity 0.7s ease, transform 0.7s ease";


    startScreen.style.opacity = "0";

    startScreen.style.transform =
        "scale(1.05)";


    setTimeout(function () {

        startScreen.style.display = "none";

        mainApp.style.display = "block";


        document.getElementById(
            "setupSection"
        ).style.display = "flex";


        document.getElementById(
            "gameSection"
        ).style.display = "none";


        document.getElementById(
            "winnerSection"
        ).style.display = "none";


        document.getElementById(
            "historySection"
        ).style.display = "none";

    }, 700);
}


// ==========================================
// SET SECRET NUMBER
// ==========================================

async function setSecretNumber() {

    const input =
        document.getElementById(
            "secretInput"
        );


    const message =
        document.getElementById(
            "setupMessage"
        );


    const value =
        Number(input.value);


    // Validation
    if (
        input.value === "" ||
        !/^\d{1,3}$/.test(input.value) ||
        value < 1 ||
        value > 100
    ) {

        message.textContent =
            "Enter a number from 1 to 100 only.";

        message.style.color =
            "#ff6680";

        return;
    }


    try {

        const player =
            setupPlayer === 1
                ? "player1"
                : "player2";


        const response =
            await fetch(
                `${API_URL}/api/game/secret`,
                {
                    method: "POST",

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    body: JSON.stringify({
                        gameId: gameId,
                        player: player,
                        secretNumber: value
                    })
                }
            );


        const data =
            await response.json();


        if (!response.ok) {

            throw new Error(
                data.message ||
                "Could not lock secret number."
            );

        }


        // PLAYER 1
        if (setupPlayer === 1) {

            player1Secret = value;

            setupPlayer = 2;


            document.getElementById(
                "setupPlayer"
            ).textContent =
                "PLAYER 2";


            document.getElementById(
                "setupText"
            ).textContent =
                "Enter your secret number";


            input.value = "";


            message.textContent =
                "Player 1 secret locked. Player 2, enter your number.";

            message.style.color =
                "#7eeeff";


            return;
        }


        // PLAYER 2
        if (setupPlayer === 2) {

            player2Secret = value;

            input.value = "";


            message.textContent =
                "Both secret numbers are locked! Starting game...";

            message.style.color =
                "#45ff9a";


            setTimeout(function () {

                startGame();

            }, 800);
        }

    }

    catch (error) {

        console.error(
            "Secret number error:",
            error
        );


        message.textContent =
            error.message;

        message.style.color =
            "#ff6680";
    }
}


// ==========================================
// START ACTUAL GAME
// ==========================================

function startGame() {

    document.getElementById(
        "setupSection"
    ).style.display = "none";


    document.getElementById(
        "gameSection"
    ).style.display = "grid";


    document.getElementById(
        "winnerSection"
    ).style.display = "none";


    player1Moves = 0;
    player2Moves = 0;

    player1Found = false;
    player2Found = false;

    currentPlayer = 1;


    document.getElementById(
        "p1Moves"
    ).textContent = "0";


    document.getElementById(
        "p2Moves"
    ).textContent = "0";


    document.getElementById(
        "p1Result"
    ).textContent = "—";


    document.getElementById(
        "p2Result"
    ).textContent = "—";


    document.getElementById(
        "totalTurns"
    ).textContent = "0";


    document.getElementById(
        "totalTurnsSide"
    ).textContent = "0";


    document.getElementById(
        "result"
    ).textContent =
        "Make your move...";


    document.getElementById(
        "result"
    ).className = "result";


    document.getElementById(
        "guessInput"
    ).value = "";


    updateTurn();
}


// ==========================================
// UPDATE TURN
// ==========================================

function updateTurn() {

    const player1Card =
        document.getElementById(
            "player1Card"
        );

    const player2Card =
        document.getElementById(
            "player2Card"
        );

    const player1Badge =
        document.getElementById(
            "player1Badge"
        );

    const player2Badge =
        document.getElementById(
            "player2Badge"
        );

    const currentPlayerText =
        document.getElementById(
            "currentPlayer"
        );

    const turnMessage =
        document.getElementById(
            "turnMessage"
        );


    if (currentPlayer === 1) {

        player1Card.classList.add(
            "active"
        );

        player2Card.classList.remove(
            "active"
        );


        player1Badge.textContent =
            "YOUR TURN";


        player2Badge.textContent =
            "WAITING";


        currentPlayerText.textContent =
            "PLAYER 1";


        turnMessage.textContent =
            "Player 1, make your guess";

    }

    else {

        player2Card.classList.add(
            "active"
        );

        player1Card.classList.remove(
            "active"
        );


        player2Badge.textContent =
            "YOUR TURN";


        player1Badge.textContent =
            "WAITING";


        currentPlayerText.textContent =
            "PLAYER 2";


        turnMessage.textContent =
            "Player 2, make your guess";

    }
}


// ==========================================
// GET FEEDBACK
// ==========================================

function getFeedback(
    guess,
    secret
) {

    const difference =
        Math.abs(
            guess - secret
        );


    if (difference === 0) {

        return {
            text: "FOUND",
            className: "found"
        };

    }


    if (guess < secret) {

        if (difference > 10) {

            return {
                text: "TOO LESS",
                className: "too-less"
            };

        }

        else {

            return {
                text: "LESS",
                className: "less"
            };

        }
    }


    if (difference > 10) {

        return {
            text: "TOO MORE",
            className: "too-more"
        };

    }

    else {

        return {
            text: "MORE",
            className: "more"
        };

    }
}


// ==========================================
// MAKE GUESS
// ==========================================

async function makeGuess() {

    const input =
        document.getElementById(
            "guessInput"
        );


    const guess =
        Number(input.value);


    const result =
        document.getElementById(
            "result"
        );


    // Validation
    if (
        input.value === "" ||
        !/^\d{1,3}$/.test(input.value) ||
        guess < 1 ||
        guess > 100
    ) {

        result.textContent =
            "Enter a number from 1 to 100 only.";

        result.className =
            "result too-more";

        return;
    }


    try {

        const player =
            currentPlayer === 1
                ? "player1"
                : "player2";


        const response =
            await fetch(
                `${API_URL}/api/game/guess`,
                {
                    method: "POST",

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    body: JSON.stringify({
                        gameId: gameId,
                        player: player,
                        guess: guess
                    })
                }
            );


        const data =
            await response.json();


        if (!response.ok) {

            throw new Error(
                data.message ||
                "Could not process guess."
            );

        }


        // Backend result
        result.textContent =
            data.result;


        result.className =
            "result " +
            getFeedbackClass(
                data.result
            );


        // Update move count
        if (
            data.player === "player1"
        ) {

            player1Moves =
                data.moves;

        }

        else {

            player2Moves =
                data.moves;

        }


        // Fetch final status
        if (
            data.status === "finished" ||
            data.status === "draw"
        ) {

            const statusResponse =
                await fetch(
                    `${API_URL}/api/game/${gameId}`
                );


            const statusData =
                await statusResponse.json();


            player1Moves =
                statusData.player1Moves;


            player2Moves =
                statusData.player2Moves;

        }


        document.getElementById(
            "p1Moves"
        ).textContent =
            player1Moves;


        document.getElementById(
            "p2Moves"
        ).textContent =
            player2Moves;


        // FOUND
        if (
            data.result === "FOUND"
        ) {

            if (currentPlayer === 1) {

                player1Found = true;


                document.getElementById(
                    "p1Result"
                ).textContent =
                    "FOUND";


                document.getElementById(
                    "player1Status"
                ).textContent =
                    "Found Player 2's number!";

            }

            else {

                player2Found = true;


                document.getElementById(
                    "p2Result"
                ).textContent =
                    "FOUND";


                document.getElementById(
                    "player2Status"
                ).textContent =
                    "Found Player 1's number!";

            }
        }


        // Total turns
        const totalTurns =
            player1Moves +
            player2Moves;


        document.getElementById(
            "totalTurns"
        ).textContent =
            totalTurns;


        document.getElementById(
            "totalTurnsSide"
        ).textContent =
            totalTurns;


        input.value = "";


        // Game finished
        if (
            data.status === "finished" ||
            data.status === "draw"
        ) {

            finishGame(data);

            return;

        }


        // Next player
        if (
            data.nextPlayer === "player1"
        ) {

            currentPlayer = 1;

        }

        else if (
            data.nextPlayer === "player2"
        ) {

            currentPlayer = 2;

        }


        updateTurn();

    }

    catch (error) {

        console.error(
            "Guess error:",
            error
        );


        result.textContent =
            error.message;


        result.className =
            "result too-more";
    }
}


// ==========================================
// CONVERT BACKEND RESULT TO CSS CLASS
// ==========================================

function getFeedbackClass(result) {

    if (result === "FOUND") {

        return "found";

    }

    if (result === "TOO LESS") {

        return "too-less";

    }

    if (result === "LESS") {

        return "less";

    }

    if (result === "TOO MORE") {

        return "too-more";

    }

    if (result === "MORE") {

        return "more";

    }

    return "";
}


// ==========================================
// FINISH GAME
// ==========================================

function finishGame(
    backendData = null
) {

    document.getElementById(
        "gameSection"
    ).style.display = "none";


    document.getElementById(
        "winnerSection"
    ).style.display = "flex";


    const winnerTitle =
        document.getElementById(
            "winnerTitle"
        );


    const winnerMessage =
        document.getElementById(
            "winnerMessage"
        );


    // Backend winner
    if (backendData) {

        if (
            backendData.winner === "player1"
        ) {

            winnerTitle.textContent =
                "PLAYER 1 WINS!";


            winnerMessage.textContent =
                "Player 1 wins according to the game rules.";

        }

        else if (
            backendData.winner === "player2"
        ) {

            winnerTitle.textContent =
                "PLAYER 2 WINS!";


            winnerMessage.textContent =
                "Player 2 wins according to the game rules.";

        }

        else if (
            backendData.winner === "draw" ||
            backendData.status === "draw"
        ) {

            winnerTitle.textContent =
                "DRAW!";


            winnerMessage.textContent =
                "Both players found the numbers in equal moves.";

        }

        else {

            winnerTitle.textContent =
                "GAME OVER";


            winnerMessage.textContent =
                "The game has finished.";

        }

    }


    // Local fallback
    else {

        if (
            player1Found &&
            player2Found
        ) {

            if (
                player1Moves <
                player2Moves
            ) {

                winnerTitle.textContent =
                    "PLAYER 1 WINS!";


                winnerMessage.textContent =
                    "Player 1 found the number in fewer moves.";

            }

            else if (
                player2Moves <
                player1Moves
            ) {

                winnerTitle.textContent =
                    "PLAYER 2 WINS!";


                winnerMessage.textContent =
                    "Player 2 found the number in fewer moves.";

            }

            else {

                winnerTitle.textContent =
                    "DRAW!";


                winnerMessage.textContent =
                    "Both players found the numbers in equal moves.";

            }

        }

        else if (player1Found) {

            winnerTitle.textContent =
                "PLAYER 1 WINS!";


            winnerMessage.textContent =
                "Player 2 could not find the number within the allowed moves.";

        }

        else if (player2Found) {

            winnerTitle.textContent =
                "PLAYER 2 WINS!";


            winnerMessage.textContent =
                "Player 1 could not find the number within the allowed moves.";

        }
    }


    // Final move display
    document.getElementById(
        "finalP1Moves"
    ).textContent =
        player1Moves;


    document.getElementById(
        "finalP2Moves"
    ).textContent =
        player2Moves;
}


// ==========================================
// RESTART GAME
// ==========================================

function restartGame() {

    gameId = null;

    player1Secret = null;
    player2Secret = null;

    setupPlayer = 1;
    currentPlayer = 1;

    player1Moves = 0;
    player2Moves = 0;

    player1Found = false;
    player2Found = false;


    // Hide winner/game
    document.getElementById(
        "winnerSection"
    ).style.display = "none";


    document.getElementById(
        "gameSection"
    ).style.display = "none";


    // Hide history
    document.getElementById(
        "historySection"
    ).style.display = "none";


    // Show setup
    document.getElementById(
        "setupSection"
    ).style.display = "flex";


    // Reset setup
    document.getElementById(
        "setupPlayer"
    ).textContent =
        "PLAYER 1";


    document.getElementById(
        "setupText"
    ).textContent =
        "Enter your secret number";


    document.getElementById(
        "secretInput"
    ).value = "";


    document.getElementById(
        "setupMessage"
    ).textContent = "";


    // Reset stats
    document.getElementById(
        "p1Moves"
    ).textContent = "0";


    document.getElementById(
        "p2Moves"
    ).textContent = "0";


    document.getElementById(
        "p1Result"
    ).textContent = "—";


    document.getElementById(
        "p2Result"
    ).textContent = "—";


    document.getElementById(
        "totalTurns"
    ).textContent = "0";


    document.getElementById(
        "totalTurnsSide"
    ).textContent = "0";


    // Reset result
    document.getElementById(
        "result"
    ).textContent =
        "Make your move...";


    document.getElementById(
        "result"
    ).className =
        "result";


    document.getElementById(
        "guessInput"
    ).value = "";


    // Show start screen
    document.getElementById(
        "startScreen"
    ).style.display = "flex";


    document.getElementById(
        "startScreen"
    ).style.opacity = "1";


    document.getElementById(
        "startScreen"
    ).style.transform =
        "scale(1)";
}


// ==========================================
// GAME HISTORY
// ==========================================

async function showGameHistory() {

    const startScreen =
        document.getElementById(
            "startScreen"
        );


    const mainApp =
        document.getElementById(
            "mainApp"
        );


    const historySection =
        document.getElementById(
            "historySection"
        );


    const historyContainer =
        document.getElementById(
            "historyContainer"
        );


    // ==========================================
    // HIDE OTHER SCREENS
    // ==========================================

    startScreen.style.display = "none";

    mainApp.style.display = "none";


    // ==========================================
    // SHOW HISTORY SCREEN
    // ==========================================

    historySection.style.display =
        "block";


    try {

        historyContainer.innerHTML =
            "<p style='text-align:center;'>Loading game history...</p>";


        const response =
            await fetch(
                `${API_URL}/api/games`
            );


        const games =
            await response.json();


        if (!response.ok) {

            throw new Error(
                games.message ||
                "Could not fetch game history."
            );

        }


        // ==========================================
        // NO GAMES
        // ==========================================

        if (games.length === 0) {

            historyContainer.innerHTML =
                "<p style='text-align:center;'>No previous games found.</p>";

            return;
        }


        // Clear previous content
        historyContainer.innerHTML = "";


        // ==========================================
        // DISPLAY GAMES
        // ==========================================

        games.forEach(function (game) {

            const card =
                document.createElement(
                    "div"
                );


            card.style.margin =
                "15px 0";


            card.style.padding =
                "20px";


            card.style.border =
                "1px solid rgba(255,255,255,0.2)";


            card.style.borderRadius =
                "12px";


            card.style.background =
                "rgba(255,255,255,0.05)";


            card.style.color =
                "white";


            // ======================================
            // RESULT
            // ======================================

            let resultText = "";


            if (
                game.status === "draw"
            ) {

                resultText =
                    "DRAW";

            }

            else if (
                game.firstFoundPlayer === "player1" &&
                game.status === "finished"
            ) {

                resultText =
                    "PLAYER 1 WINS";

            }

            else if (
                game.firstFoundPlayer === "player2" &&
                game.status === "finished"
            ) {

                resultText =
                    "PLAYER 2 WINS";

            }

            else {

                resultText =
                    "IN PROGRESS";

            }


            // ======================================
            // HISTORY CARD
            // ======================================

            card.innerHTML = `

                <h3 style="margin-top:0;">
                    ${game.gameId}
                </h3>


                <p>
                    <strong>Player 1:</strong>
                    ${game.player1?.name || "Unknown"}
                </p>


                <p>
                    <strong>Player 2:</strong>
                    ${game.player2?.name || "Unknown"}
                </p>


                <p>
                    <strong>Result:</strong>
                    ${resultText}
                </p>


                <p>
                    <strong>Player 1 Moves:</strong>
                    ${game.player1Moves}
                </p>


                <p>
                    <strong>Player 2 Moves:</strong>
                    ${game.player2Moves}
                </p>


                <p>
                    <strong>Status:</strong>
                    ${game.status}
                </p>

            `;


            historyContainer.appendChild(
                card
            );

        });

    }

    catch (error) {

        console.error(
            "Game history error:",
            error
        );


        historyContainer.innerHTML = `

            <p
                style="
                    color:#ff6680;
                    text-align:center;
                "
            >
                ${error.message}
            </p>

        `;

    }
}


// ==========================================
// CLOSE GAME HISTORY
// ==========================================

function closeGameHistory() {

    const startScreen =
        document.getElementById(
            "startScreen"
        );


    const mainApp =
        document.getElementById(
            "mainApp"
        );


    const historySection =
        document.getElementById(
            "historySection"
        );


    // Hide history
    historySection.style.display =
        "none";


    // Keep game hidden
    mainApp.style.display =
        "none";


    // Show start screen
    startScreen.style.display =
        "flex";


    // Restore start screen
    startScreen.style.opacity =
        "1";


    startScreen.style.transform =
        "scale(1)";
}