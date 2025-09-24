/**
 * Russian Roulette Game
 * Players take turns pulling the trigger of a gun with one bullet in a 6-chambered revolver.
 * The game runs for 3 rounds, tracking wins and eliminating players.
 * Author: Kia Torabian
 * Date: 2/26/2025
 */

document.addEventListener("DOMContentLoaded", function () {
    let setupForm = document.getElementById("player-setup");
    let numPlayersInput = document.getElementById("num-players");
    let playerInputsDiv = document.getElementById("player-inputs");
    let gameScreen = document.getElementById("game-screen");
    let startScreen = document.getElementById("start-screen");
    let turnDisplay = document.getElementById("turn-display");
    let resultDisplay = document.getElementById("result");
    let playersLeftDisplay = document.getElementById("players-left");
    let triggerButton = document.getElementById("trigger");
    let playAgainBtn = document.getElementById("play-again");
    let helpBtn = document.getElementById("help");
    let helpText = document.getElementById("help-text");
    // Creates and appends a scoreboard
    let scoreBoard = document.getElementById("score-board");
    let gunshotSound = document.getElementById("gunshot-sound");
    let emptyClickSound = document.getElementById("empty-click-sound");

    // Game variables
    let players = [];
    let alivePlayers = [];
    let scores = []; // tracks rounds won 
    let chambers = [];
    let currentPlayerIndex = 0;

    // Multi-round play variables
    let round = 1;
    const maxRounds = 3;

    /**
    * Event listener for the number of players input.
    * Dynamically creates player name and color input fields.
    */
    numPlayersInput.addEventListener("input", function () {
        let numPlayers = parseInt(numPlayersInput.value);
        playerInputsDiv.innerHTML = ""; // Clear previous inputs

        if (numPlayers < 2 || numPlayers > 4 || isNaN(numPlayers)) return;

        for (let i = 1; i <= numPlayers; i++) {
            let inputDiv = document.createElement("div");
            inputDiv.innerHTML = `
                <label>Player ${i} Name:</label>
                <input type="text" id="player${i}-name" required>
                <label>Favorite Color:</label>
                <input type="color" id="player${i}-color" required class="color-picker">
            `;
            playerInputsDiv.appendChild(inputDiv);
        }

        // When a player picks a color, updates the input's background
        let colorPickers = document.querySelectorAll(".color-picker");
        for (let i = 0; i < colorPickers.length; i++) {
            colorPickers[i].addEventListener("input", function () {
                this.style.backgroundColor = this.value;
            });
        }
    });

    /**
     * Event listener for the setup form submission.
     * Initializes players and starts the game.
     * @param {Event} event - The form submission event.
     */
    setupForm.addEventListener("submit", function (event) {
        event.preventDefault(); // Stops the form from reloading the page

        // Clears any existing error message
        let errorDiv = document.getElementById("error-message");
        if (errorDiv) {
            errorDiv.innerHTML = "";
        }

        let numPlayers = parseInt(numPlayersInput.value);
        if (numPlayers < 2 || numPlayers > 4 || isNaN(numPlayers)) {
            if (!errorDiv) {
                errorDiv = document.createElement("div");
                errorDiv.id = "error-message";
                errorDiv.classList.add("error-message");
                playerInputsDiv.appendChild(errorDiv);
            }
            errorDiv.innerHTML = "Please enter a valid number of players (2-4).";
            return;
        }

        let tempPlayers = [];
        // Gets player names and colors
        for (let i = 1; i <= numPlayers; i++) {
            let nameInput = document.getElementById(`player${i}-name`);
            let colorInput = document.getElementById(`player${i}-color`);

            if (!nameInput || !colorInput || nameInput.value.trim() === "") {
                if (!errorDiv) {
                    errorDiv = document.createElement("div");
                    errorDiv.id = "error-message";
                    errorDiv.style.color = "red";
                    errorDiv.style.fontSize = "18px";
                    errorDiv.style.marginTop = "10px";
                    playerInputsDiv.appendChild(errorDiv);
                }
                errorDiv.innerHTML = "Please enter a name for Player " + i;
                return;
            }

            let name = nameInput.value.trim();
            let color = colorInput.value;
            tempPlayers.push({ name: name, color: color, alive: true });
        }

        // Checks for duplicate names
        let nameSet = new Set(tempPlayers.map(player => player.name));
        if (nameSet.size !== tempPlayers.length) {
            if (!errorDiv) {
                errorDiv = document.createElement("div");
                errorDiv.id = "error-message";
                errorDiv.style.color = "red";
                errorDiv.style.fontSize = "18px";
                errorDiv.style.marginTop = "10px";
                playerInputsDiv.appendChild(errorDiv);
            }
            errorDiv.innerHTML = "Player names must be unique. Please enter different names for each player.";
            return;
        }

        // If everything is valid, clears any error message
        if (errorDiv) {
            errorDiv.innerHTML = "";
        }

        // Sets up game data
        players = tempPlayers;
        alivePlayers = players.map((player, index) => index);
        scores = new Array(numPlayers).fill(0); // Initializes all scores to 0
        round = 1; // Starts with round 1

        // Hides the setup screen and show the game screen
        startScreen.style.display = "none";
        gameScreen.style.display = "block";

        resetRound();
    });


    /**
     * Updates the turn display with the current player's name and color.
     */
    function updateTurnDisplay() {
        if (alivePlayers.length > 1) {
            let currentPlayer = players[alivePlayers[currentPlayerIndex]];
            turnDisplay.innerHTML = `${currentPlayer.name}'s Turn`;
            turnDisplay.style.color = currentPlayer.color;
            turnDisplay.classList.add("turn-highlight");
            playersLeftDisplay.innerHTML = alivePlayers.length;
        }
    }

    /**
     * Ends the current round and updates scores.
     */
    function finishRound() {
        let winnerIndex = alivePlayers[0];
        scores[winnerIndex]++; // Awards a round win
        updateScoreBoard();
        resultDisplay.innerHTML = `🏆 ${players[winnerIndex].name} wins Round ${round}!`;
        triggerButton.disabled = true;

        if (round < maxRounds) {
            round++;
            // Start the next round after a delay
            setTimeout(resetRound, 1000);
        } else {
            // After three rounds, calculates the overall winner
            let maxWins = Math.max(...scores);
            let winners = players.filter((player, index) => scores[index] === maxWins);
            let message = "";
            if (winners.length === 1) {
                message = `${winners[0].name} is the Winner!`;
            } else {
                message = "It's a tie between " + winners.map(function (player) {
                    return player.name;
                }).join(" & ") + "!"; //map method: https://www.w3schools.com/jsref/jsref_map.asp
            }
            showWinnerMessage(message);
            playAgainBtn.style.display = "block";
        }
    }

    /**
     * Event listener for the "Trigger" button.
     * Simulates firing the gun, determines if the current player is eliminated, 
     * and updates the game state accordingly.
     * Plays gunshot or empty click sound based on bullet presence.
     * Eliminates a player if the chamber contains a bullet.
     * Moves to the next player if the chamber is empty.
     * Reshuffles the chambers if they are empty.
     */
    triggerButton.addEventListener("click", function () {
        // AddS recoil animation effect
        triggerButton.classList.add("trigger-active");
        setTimeout(function () {
            triggerButton.classList.remove("trigger-active");
        }, 300);

        if (alivePlayers.length === 1) return;

        let bulletFired = chambers.pop();
        let currentPlayer = players[alivePlayers[currentPlayerIndex]];

        if (bulletFired) {
            gunshotSound.currentTime = 0;
            gunshotSound.play();

            resultDisplay.innerHTML = `💀 Bang! ${currentPlayer.name} is eliminated!`;
            resultDisplay.style.display = "block";
            alivePlayers.splice(currentPlayerIndex, 1);
            playersLeftDisplay.innerHTML = alivePlayers.length;

            if (alivePlayers.length === 1) {
                setTimeout(function() {
                    finishRound();
                }, 2000); 
                return;
            }

            if (currentPlayerIndex >= alivePlayers.length) {
                currentPlayerIndex = 0;
            }
        } else {
            emptyClickSound.currentTime = 0;
            emptyClickSound.play();

            resultDisplay.innerHTML = `😮‍💨 Oohhh! ${currentPlayer.name} is safe!`;
            currentPlayerIndex = (currentPlayerIndex + 1) % alivePlayers.length;
        }

        if (chambers.length === 0) {
            chambers = [false, false, false, false, false, true];
            chambers.sort(function () {
                return Math.random() - 0.5;
            });
        }


    });

    /**
     * Updates the scoreboard to display the number of rounds won by each player.
     * Iterates through the players and updates their scores on the UI.
     * 
     * @param {void}
     * @return {void}
     */
    function updateScoreBoard() {
        scoreBoard.innerHTML = "<h3>Round Wins:</h3>";
        for (let i = 0; i < players.length; i++) {
            scoreBoard.innerHTML += "<p style = '" + players[i].color + "'>" + players[i].name + ": " + scores[i] + " Round(s) Won </p>";
        }
    }

    /**
     * Event listener for the "Play Again" button.
     * Resets the game by clearing player data and returning to the setup screen.
     */
    playAgainBtn.addEventListener("click", function () {
        gameScreen.style.display = "none"; // Hides the game screen
        startScreen.style.display = "block"; // Shows the setup screen

        numPlayersInput.value = "";
        playerInputsDiv.innerHTML = "";
        players = [];
        alivePlayers = [];
        scores = [];
        scoreBoard.innerHTML = ""; // Clears previous scoreboard contents
    });

    /**
    * Event listener for the "Help" button.
    * Toggles the visibility of the help text when clicked.
    */
    helpBtn.addEventListener("click", function () {
        if (helpText.style.display === "none") {
            helpText.style.display = "block";
        } else {
            helpText.style.display = "none";
        }
    });

    /**
     * Helper function to display a round start message.
     * @param {number} roundNumber - The round number to display.
     */
    function showRoundMessage(roundNumber) {
        // Disables the trigger button while the message is showing
        triggerButton.disabled = true;

        let roundMessage = document.createElement("div");
        roundMessage.id = "round-message";
        roundMessage.innerHTML = `Round ${roundNumber}`;
        // Appends to the game screen container
        gameScreen.appendChild(roundMessage);

        // Removes the message after 3 seconds and re-enable the trigger button
        setTimeout(function () {
            roundMessage.remove();
            triggerButton.disabled = false;
        }, 3000);
    }

    /**
    * Resets the game for a new round.
    * Reinitializes alive players, shuffles the bullet chamber, and updates the UI.
    * @param {void}
    * @return {void}
    */
    function resetRound() {
        chambers = [false, false, false, false, false, true]; // One bullet, five empty
        // Shuffles chambers randomly
        chambers.sort(function () {
            return Math.random() - 0.5;
        });
        // Reinitializes alivePlayers to include all players
        alivePlayers = players.map((player, index) => index);
        currentPlayerIndex = 0;
        resultDisplay.innerHTML = "<br>";
        updateTurnDisplay();

        // Displays round start animation and disables the trigger during the animation
        showRoundMessage(round);
    }

    /**
     * Helper function to show the winner message.
     * @param {string} message - The message to display.
     */
    function showWinnerMessage(message) {
        playAgainBtn.disabled = true;
        let winnerDiv = document.createElement("div");
        winnerDiv.id = "winner-message";
        winnerDiv.innerHTML = message;
        document.body.appendChild(winnerDiv);

        // Removes the message after 5 seconds
        setTimeout(function () {
            winnerDiv.remove();
            playAgainBtn.disabled = false;
        }, 5000);
    }
});
