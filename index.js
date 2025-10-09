require('dotenv').config()
const express = require("express")
const socket = require("socket.io")
const http = require("http")
const path = require("path")
const { Chess } = require("chess.js")
const app = express()
const server = http.createServer(app)
const io = socket(server)
const chess = new Chess()
const debuger = require("debug")("development", "Success")
const PORT = process.env.PORT || 3000
let players = {}
let currentPlayer = "w"
app.set("view engine", "ejs")
app.use(express.static(path.join(__dirname, "public")))
app.get("/", function (req, res) {
    res.render("index", { title: "Chess game" })
})

io.on("connection", function (uniquesocket) {
    console.log("connected");
    if (!players.white) {
        players.white = uniquesocket.id;
        uniquesocket.emit("playerRole", "w")
    }
    else if (!players.black) {
        players.black = uniquesocket.id;
        uniquesocket.emit("playerRole", "b")
    }
    else {
        uniquesocket.emit("spectactorRole")
    }

    uniquesocket.on("disconnect", function () {
        if (uniquesocket.id === players.white) {
            delete players.white;
        }
        else if (uniquesocket.id === players.black) {
            delete players.black;
        }
    })

    uniquesocket.on("move", (move) => {
        try {
            if (chess.turn() === "w" && uniquesocket.id !== players.white) return
            if (chess.turn() === "b" && uniquesocket.id !== players.black) return

            const result = chess.move(move)
            if (result) {
                currentPlayer = chess.turn()
                io.emit("move", move)
                io.emit("boardState", chess.fen())

                if(chess.isGameOver()){
                    let winner = null
                    if(chess.isCheckmate()){
                        winner = chess.turn() === "w" ? "Black" : "White"
                        io.emit("gameOver",{result:"checkmate",winner:winner})
                    }
                    else if(chess.isStalemate()){
                        io.emit("gameOver",{result:"stalemate"})
                    }
                    else if(chess.isDraw()){
                        io.emit("gameOver",{result:"draw"})
                    }
                    else{
                        io.emit("gameOver",{result:"unknown"})
                    }
                }
            }
            else {
                console.log("Invalid move ", move)
                uniquesocket.emit("invalid Move", move)
            }
        } catch (err) {
            console.log(err);
            uniquesocket.emit("Invalid Move",move)
        }
    })
})

// server.listen(PORT, () => debuger(`Server Started at PORT ${PORT}`))
module.exports = app