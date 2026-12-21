import React, { useState, useEffect, useRef, useContext } from 'react';
import { Chess } from 'chess.js';
import { Chessboard } from 'react-chessboard';
import { Spinner, Table, Modal } from 'react-bootstrap';
import UserContext from '../../Context/UserContext';
import { GenerateMove } from '../Utils/GenerateMove';

import chess_move_sound from '../../assets/chess_move_sound.mp3';

function Computer() {
    const [fen, setFen] = useState(
        'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
    );

    const [moves, setMoves] = useState([]);
    const [playerColor, setPlayerColor] = useState('');
    const [turn, setTurn] = useState('');
    const [matchStatus, setMatchStatus] = useState('Ongoing');
    const [inCheck, setInCheck] = useState(false);
    const [showPopUp, setShowPopUp] = useState(false);
    const [squareStyles, setSquareStyles] = useState({});
    const [isLoading, setIsLoading] = useState(true);

    // Keep one Chess instance throughout the game.
    const chessRef = useRef(new Chess());

    const User = useContext(UserContext);

    const movesRef = useRef([]);
    const playerColorRef = useRef('white');
    const isMounted = useRef(true);
    const computerTimer = useRef(null);

    // Check whether the game has ended.
    const checkWinStatus = (lastMoveColor) => {
        const chess = chessRef.current;

        let winner = '';

        if (chess.isDraw()) {
            winner = 'draw';
        } else if (chess.isCheckmate()) {
            winner = lastMoveColor;
        }

        if (winner !== '') {
            if (winner === 'draw') {
                setMatchStatus('Game draw');
            } else if (winner === playerColorRef.current) {
                setMatchStatus('You Won');
            } else {
                setMatchStatus('You Lose');
            }

            setShowPopUp(true);
        }
    };

    // Scroll to the latest move.
    const updateScroll = () => {
        const element = document.getElementById('moves-table-container');

        if (element) {
            element.scrollTop = element.scrollHeight;
        }
    };

    useEffect(() => {
        if (movesRef.current.length !== moves.length) {
            updateScroll();
        }

        movesRef.current = moves;
    }, [moves]);

    // Initialize the game.
    useEffect(() => {
        isMounted.current = true;

        setTurn('white');
        setPlayerColor('white');
        playerColorRef.current = 'white';
        setIsLoading(false);

        return () => {
            isMounted.current = false;
            clearTimeout(computerTimer.current);
        };
    }, []);

    // Play move sound.
    const playSound = (className) => {
        const audioElement = document.getElementsByClassName(className)[0];

        if (audioElement) {
            audioElement.currentTime = 0;
            audioElement.play().catch(() => {});
        }
    };

    // Update the React states after a move.
    const updateGame = () => {
        const chess = chessRef.current;
        const newFen = chess.fen();

        setFen(newFen);
        setMoves([...movesRef.current, {
            from: chess.history({ verbose: true }).at(-1).from,
            to: chess.history({ verbose: true }).at(-1).to
        }]);

        setInCheck(chess.isCheck() && !chess.isCheckmate());

        setTurn(chess.turn() === 'w' ? 'white' : 'black');
    };

    // Handle the player's move.
    const handleMove = (move) => {
        const chess = chessRef.current;

        if (chess.turn() !== 'w' || turn !== playerColor) {
            return false;
        }

        try {
            const result = chess.move(move);

            if (!result) {
                return false;
            }

            playSound('audio-element');

            updateGame();
            checkWinStatus('white');

            if (chess.isGameOver()) {
                return true;
            }

            // Generate the computer's move using your existing Minimax function.
            computerTimer.current = setTimeout(() => {
                if (!isMounted.current || chess.isGameOver()) {
                    return;
                }

                const computerMove = GenerateMove(chess.fen());

                if (!computerMove) {
                    return;
                }

                try {
                    const computerResult = chess.move(computerMove);

                    if (!computerResult) {
                        return;
                    }

                    updateGame();
                    checkWinStatus('black');

                    playSound('audio-element2');
                } catch (error) {
                    console.error('Computer move error:', error);
                }
            }, 500);

            return true;
        } catch (error) {
            return false;
        }
    };

    // Highlight possible moves when hovering over a square.
    const onMouseOverSquare = ({ square }) => {
        const chess = chessRef.current;

        if (!square) {
            return;
        }

        const possibleMoves = chess.moves({
            square,
            verbose: true
        });

        const styling = {};

        for (let i = 0; i < possibleMoves.length; i++) {
            styling[possibleMoves[i].to] = {
                background: 'radial-gradient(circle, #b5e48c 38%, transparent 40%)',
                borderRadius: '50%'
            };
        }

        setSquareStyles(styling);
    };

    const onMouseOutSquare = () => {
        setSquareStyles({});
    };

    if (isLoading) {
        return (
            <div className="Spinner">
                <Spinner animation="border" variant="primary" />
            </div>
        );
    }

    return (
        <div id="GameContainer">

            {/* Game result modal */}
            <Modal
                show={showPopUp}
                backdrop="static"
                onHide={() => setShowPopUp(false)}
                keyboard={false}
            >
                <Modal.Header closeButton>
                    <Modal.Title>{matchStatus}</Modal.Title>
                </Modal.Header>
            </Modal>

            <div id="wrapper">

                {/* Left sidebar */}
                <div id="left-sidebar-wrapper">
                    <Table striped bordered hover variant="dark">
                        <tbody>
                            {inCheck && (
                                <tr>
                                    <td colSpan="2" id="in-check-text">
                                        {turn.charAt(0).toUpperCase() + turn.slice(1)} in Check
                                    </td>
                                </tr>
                            )}

                            <tr>
                                <td>Turn</td>
                                <td>{turn}</td>
                            </tr>

                            <tr>
                                <td>Your Color</td>
                                <td>{playerColor}</td>
                            </tr>

                            <tr>
                                <td>Status</td>
                                {matchStatus === 'Ongoing' ? (
                                    <td>{matchStatus}</td>
                                ) : matchStatus === 'You Won' ? (
                                    <td id="win-status">You Won</td>
                                ) : (
                                    <td id="lose-status">{matchStatus}</td>
                                )}
                            </tr>
                        </tbody>
                    </Table>
                </div>

                {/* Chessboard */}
                <div id="chessboard-wrapper">

                    <div id="player-information-opponent">
                        <div>Computer</div>
                        <div>Rating: Unknown</div>
                    </div>

                    <div id="chessboard">
                        <Chessboard
                            options={{
                                id: 'computer-chessboard',
                                position: fen,
                                boardOrientation: playerColor,
                                boardWidth: 550,
                                allowDragging: turn === playerColor && !showPopUp,
                                onPieceDrop: ({ sourceSquare, targetSquare }) => {
                                    return handleMove({
                                        from: sourceSquare,
                                        to: targetSquare,
                                        promotion: 'q'
                                    });
                                },
                                onMouseOverSquare,
                                onMouseOutSquare,
                                squareStyles,
                                lightSquareStyle: {
                                    backgroundColor: 'AliceBlue'
                                },
                                darkSquareStyle: {
                                    backgroundColor: '#007f5f'
                                }
                            }}
                        />
                    </div>

                    <div id="player-information-you">
                        <div>
                            Username: {User?.user?.username || 'Unknown'}
                        </div>
                        <div>
                            Rating: {User?.user?.rating || 'Unknown'}
                        </div>
                    </div>
                </div>

                {/* Right sidebar - Move history */}
                <div id="right-sidebar-wrapper">
                    <div id="moves-table-container">
                        <Table striped bordered hover variant="dark">
                            <thead>
                                <tr>
                                    <th colSpan="2" id="moves-header">
                                        Moves
                                    </th>
                                </tr>
                            </thead>

                            <tbody>
                                {moves.map((move, index) => (
                                    <tr key={index}>
                                        <td
                                            className={
                                                index % 2 === 0
                                                    ? 'move-color-indicator-white'
                                                    : 'move-color-indicator-black'
                                            }
                                        />

                                        <td className="move-text">
                                            {`${move.from} -> ${move.to}`}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </Table>
                    </div>
                </div>
            </div>

            {/* Move sounds */}
            <audio className="audio-element">
                <source type="audio/mp3" src={chess_move_sound} />
            </audio>

            <audio className="audio-element2">
                <source type="audio/mp3" src={chess_move_sound} />
            </audio>
        </div>
    );
}

export default Computer;
