const socket = io();
const chess = new Chess();
const boardElement = document.querySelector(".chessboard")
let draggedPiece = null
let sourceSquare = null
let playerRole = null

const renderBoard = () => {
    const board = chess.board()
    boardElement.innerHTML = ""
    board.forEach((row, rowindex) => {
        row.forEach((square, squareindex) => {
            const squarElement = document.createElement("div")
            squarElement.classList.add("square",
                (rowindex + squareindex) % 2 === 0 ? "light" : "dark"
            )
            squarElement.dataset.row = rowindex
            squarElement.dataset.col = squareindex

            if (square) {
                const pieceElement = document.createElement("div")
                pieceElement.classList.add(
                    "piece",
                    square.color === "w" ? "white" : "black"
                )
                pieceElement.innerText = getPieceUnicode(square)
                pieceElement.draggable = playerRole === square.color;
                pieceElement.addEventListener("dragstart", (e) => {
                    if (pieceElement.draggable) {
                        draggedPiece = pieceElement
                        sourceSquare = { row: rowindex, col: squareindex }
                        e.dataTransfer.setData("text/plain", "")
                    }
                })
                pieceElement.addEventListener("dragend", (e) => {
                    draggedPiece = null
                    sourceSquare = null
                })

                squarElement.appendChild(pieceElement)
            }

            squarElement.addEventListener("dragover", function (e) {
                e.preventDefault()
            })

            squarElement.addEventListener("drop", function (e) {
                e.preventDefault();
                if (draggedPiece) {
                    const targetSource = {
                        row: parseInt(squarElement.dataset.row),
                        col: parseInt(squarElement.dataset.col)
                    }
                    if (sourceSquare.row === targetSource.row && sourceSquare.col === targetSource.col) {
                        renderBoard()
                        return
                    }
                    handleMove(sourceSquare, targetSource)
                }
            })
            boardElement.appendChild(squarElement)
        })
    });
    if (playerRole === "b") {
        boardElement.classList.add("flipped")
    }
    else {
        boardElement.classList.remove("flipped")
    }
}
const handleMove = (source, target) => {
    const sourcePos = `${String.fromCharCode(97 + source.col)}${8 - source.row}`
    const sourcePiece = chess.get(sourcePos)
    if (
        sourcePiece && sourcePiece.type === "p" && ((sourcePiece.color === "w" && target.row === 0) || (sourcePiece.color === "b" && target.row === 7))
    ) {
        showPromotionChoice(source, target, sourcePiece.color)
        return
    }
    const move = {
        from: sourcePos,
        to: `${String.fromCharCode(97 + target.col)}${8 - target.row}`,
    }
    socket.emit("move", move)
}

const showPromotionChoice = (source, target, color) => {
    const promotionModal = document.createElement("div")
    promotionModal.classList.add("promotion-modal")
    const pieces = ['q', 'r', 'b', 'n']
    pieces.forEach(piece => {
        const button = document.createElement("button");
        button.innerText = getPieceUnicode({ type: piece, color: color })
        button.classList.add("promotion-choice")
        button.addEventListener("click", () => {
            const move = {
                from: `${String.fromCharCode(97 + source.col)}${8 - source.row}`,
                to: `${String.fromCharCode(97 + target.col)}${8 - target.row}`,
                promotion: piece,
            }
            socket.emit("move", move)
            document.body.removeChild(promotionModal)
        })
        promotionModal.appendChild(button)
    })
    document.body.appendChild(promotionModal)
}

const getPieceUnicode = (piece) => {
    const unicodePieces = {
        p: piece.color === "w" ? "♙" : "♙",
        r: piece.color === "w" ? "♖" : "♜",
        n: piece.color === "w" ? "♘" : "♞",
        b: piece.color === "w" ? "♗" : "♝",
        q: piece.color === "w" ? "♕" : "♛",
        k: piece.color === "w" ? "♔" : "♚",
    }
    return unicodePieces[piece.type] || ""
}

socket.on("playerRole", function (role) {
    playerRole = role
    renderBoard()
})

socket.on("spectatorRole", function () {
    playerRole = null
    renderBoard()
})

socket.on("boardState", function (fen) {
    chess.load(fen)
    renderBoard()
})

socket.on("move", function (move) {
    chess.move(move)
    renderBoard()
})

socket.on("gameOver", function (data) {
    let message = "Game Over!"
    if (data.result === "checkmate") {
        message = `Checkmate! ${data.winner} wins.`
    }
    else if (data.result === "stalemate") {
        message = `Stalemate! It's a draw.`
    }
    else if (data.result === "draw") {
        message = "It's a draw."
    }
    setTimeout(() => alert(message), 200)
})

renderBoard()