
import React, { useState, useEffect, useRef, useContext } from 'react';
import axios from 'axios';
import { io } from 'socket.io-client';
import { Chess } from 'chess.js';
import { Chessboard } from 'react-chessboard';
import { URL } from '../Utils/config';
import Modal from 'react-bootstrap/Modal';
import { useNavigate, useLocation, useParams } from 'react-router-dom';
import { Alert, Spinner, Table } from 'react-bootstrap';
import UserContext from '../../Context/UserContext';

import chess_move_sound from '../../assets/chess_move_sound.mp3';

function Game() {
    const [fen, setFen] = useState(
        'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
    );

    const [moves, setMoves] = useState([]);
    const [turn, setTurn] = useState('');
    const [playerColor, setPlayerColor] = useState('');
    const [matchStatus, setMatchStatus] = useState('Ongoing');
    const [inCheck, setInCheck] = useState(false);
    const [showPopUp, setShowPopUp] = useState(false);

    const [opponentDetails, setOpponentDetails] = useState({
        username: '',
        rating: 0,
    });

    const [squareStyles, setSquareStyles] = useState({});
    const [redirectToLogin, setRedirectToLogin] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [isLobbyFull, setIsLobbyFull] = useState(false);

    const chessRef = useRef(new Chess());
    const socketRef = useRef(null);
    const movesRef = useRef([]);
    const playerColorRef = useRef('');
    const isMounted = useRef(false);
    const matchStatusRef = useRef('Ongoing');

    const User = useContext(UserContext);

    const navigate = useNavigate();
    const location = useLocation();
    const { gameId } = useParams();

    // Update match status.
    const updateMatchStatus = (status) => {
        matchStatusRef.current = status;
        setMatchStatus(status);
    };

    // Add move to history.
    const addMove = (move) => {
        const updatedMoves = [
            ...movesRef.current,
            {
                from: move.from,
                to: move.to,
            },
        ];

        movesRef.current = updatedMoves;
        setMoves(updatedMoves);
    };

    // Play move sound.
    const playMoveSound = () => {
        const audioElement =
            document.getElementsByClassName('audio-element')[0];

        if (audioElement) {
            audioElement.currentTime = 0;
            audioElement.play().catch(() => {});
        }
    };

    // Check game result.
    const checkWinStatus = async (lastMoveColor, cancelToken) => {
        const chess = chessRef.current;

        let winner = '';

        if (chess.isDraw()) {
            winner = 'draw';
        } else if (chess.isCheckmate()) {
            winner = lastMoveColor;
        }

        if (!winner) return;

        const status =
            winner === 'draw'
                ? 'Game Draw'
                : lastMoveColor === playerColorRef.current
                    ? 'You Won'
                    : 'You Lose';

        updateMatchStatus(status);
        setShowPopUp(true);

        try {
            const config = cancelToken
                ? { cancelToken }
                : {};

            await axios.post(
                `${URL}/g/gameStatus`,
                {
                    winner,
                    gameId,
                },
                config
            );
        } catch (error) {
            if (!axios.isCancel(error)) {
                console.error('Game status error:', error);
            }
        }
    };

    // Scroll move history.
    useEffect(() => {
        const element = document.getElementById(
            'moves-table-container'
        );

        if (element) {
            element.scrollTop = element.scrollHeight;
        }
    }, [moves]);

    // Fetch opponent information.
    const fetchOpponentDetails = async (color, cancelToken) => {
        try {
            const token = localStorage.getItem('token');

            const response = await axios.get(
                `${URL}/g/getOpponentDetails`,
                {
                    headers: { token },
                    params: {
                        gameId,
                        color,
                    },
                    cancelToken,
                }
            );

            if (
                isMounted.current &&
                response.data.bothPlayerJoined
            ) {
                setOpponentDetails({
                    username: response.data.username,
                    rating: response.data.rating,
                });
            }
        } catch (error) {
            if (!axios.isCancel(error)) {
                console.error(
                    'Opponent details error:',
                    error
                );
            }
        }
    };

    // Initialize multiplayer game.
    useEffect(() => {
        const cancelSource = axios.CancelToken.source();

        isMounted.current = true;

        const socket = io(URL);
        socketRef.current = socket;

        const joinGame = async () => {
            try {
                const token = localStorage.getItem('token');

                // Verify login.
                const user = await axios.post(
                    `${URL}/u/verifyToken`,
                    { token },
                    {
                        cancelToken: cancelSource.token,
                    }
                );

                if (!isMounted.current) return;

                if (!user.data.isValid) {
                    setRedirectToLogin(true);
                    setIsLoading(false);
                    return;
                }

                // Join game.
                const game = await axios.post(
                    `${URL}/g/join`,
                    {
                        gameId,
                        userId: user.data.id,
                    },
                    {
                        cancelToken: cancelSource.token,
                    }
                );

                if (!isMounted.current) return;

                const gameData = game.data;
                const chess = chessRef.current;

                // Load saved chess position.
                chess.load(gameData.fen);

                setFen(chess.fen());

                // Load move history.
                movesRef.current = gameData.moves || [];
                setMoves(movesRef.current);

                // Set player color.
                const color = String(
                    gameData.playerColor
                ).toLowerCase();

                playerColorRef.current = color;
                setPlayerColor(color);

                // Set current turn.
                setTurn(
                    chess.turn() === 'w'
                        ? 'white'
                        : 'black'
                );

                setInCheck(
                    chess.isCheck() && !chess.isCheckmate()
                );

                // Check previously completed game.
                if (gameData.winner) {
                    const status =
                        gameData.winner === 'draw'
                            ? 'Game Draw'
                            : String(gameData.winner).toLowerCase() === color
                                ? 'You Won'
                                : 'You Lose';

                    updateMatchStatus(status);
                    setShowPopUp(true);
                } else {
                    updateMatchStatus('Ongoing');
                }

                // Fetch opponent.
                await fetchOpponentDetails(
                    color,
                    cancelSource.token
                );

                if (!isMounted.current) return;

                setIsLoading(false);

                // Receive opponent's move.
                const handleReceiveMove = (data) => {
                    if (!isMounted.current) return;

                    // Ignore our own move.
                    if (
                        String(data.playerColor).toLowerCase() ===
                        playerColorRef.current
                    ) {
                        return;
                    }

                    const currentChess = chessRef.current;

                    try {
                        currentChess.load(data.fen);
                    } catch (error) {
                        console.error(
                            'Invalid received FEN:',
                            error
                        );
                        return;
                    }

                    playMoveSound();

                    addMove(data.move);

                    setFen(currentChess.fen());

                    setTurn(
                        currentChess.turn() === 'w'
                            ? 'white'
                            : 'black'
                    );

                    setInCheck(
                        currentChess.isCheck() &&
                        !currentChess.isCheckmate()
                    );

                    setSquareStyles({});

                    checkWinStatus(
                        data.playerColor,
                        cancelSource.token
                    );
                };

                // Opponent joined.
                const handleUserJoined = () => {
                    fetchOpponentDetails(
                        color,
                        cancelSource.token
                    );
                };

                socket.on(
                    'receiveMove',
                    handleReceiveMove
                );

                socket.on(
                    'userJoined',
                    handleUserJoined
                );

                // Join Socket.IO room.
                socket.emit('join', { gameId });

            } catch (error) {
                if (!axios.isCancel(error)) {
                    console.error('Join game error:', error);

                    if (isMounted.current) {
                        setIsLobbyFull(true);
                    }
                }

                if (isMounted.current) {
                    setIsLoading(false);
                }
            }
        };

        joinGame();

        return () => {
            isMounted.current = false;

            cancelSource.cancel(
                'API calls cancelled'
            );

            socket.off('receiveMove');
            socket.off('userJoined');
            socket.disconnect();

            socketRef.current = null;
        };
    }, [gameId]);

    // Handle player's move.
    // react-chessboard v5.12.4 uses an object argument.
    const handleMove = ({
        sourceSquare,
        targetSquare,
    } = {}) => {
        const chess = chessRef.current;

        // Validate callback arguments.
        if (
            typeof sourceSquare !== 'string' ||
            typeof targetSquare !== 'string'
        ) {
            console.error(
                'Invalid move squares:',
                sourceSquare,
                targetSquare
            );
            return false;
        }

        // Validate player color.
        if (
            playerColorRef.current !== 'white' &&
            playerColorRef.current !== 'black'
        ) {
            console.error(
                'Invalid player color:',
                playerColorRef.current
            );
            return false;
        }

        // Check whose turn it is.
        const currentTurn =
            chess.turn() === 'w'
                ? 'white'
                : 'black';

        if (currentTurn !== playerColorRef.current) {
            console.log(
                'Waiting for opponent. Current turn:',
                currentTurn
            );
            return false;
        }

        if (matchStatusRef.current !== 'Ongoing') {
            return false;
        }

        try {
            // Make legal chess move.
            const move = chess.move({
                from: sourceSquare,
                to: targetSquare,
                promotion: 'q',
            });

            if (!move) {
                return false;
            }

            const newFen = chess.fen();

            const moveData = {
                from: move.from,
                to: move.to,
                promotion: move.promotion,
            };

            // Update local board.
            setFen(newFen);
            addMove(move);

            setTurn(
                chess.turn() === 'w'
                    ? 'white'
                    : 'black'
            );

            setInCheck(
                chess.isCheck() && !chess.isCheckmate()
            );

            setSquareStyles({});

            playMoveSound();

            // Send move to opponent.
            if (socketRef.current) {
                socketRef.current.emit('postMove', {
                    gameId,
                    playerColor: playerColorRef.current,
                    move: moveData,
                    fen: newFen,
                });
            }

            // Check game result.
            checkWinStatus(
                playerColorRef.current
            );

            // Save move in backend.
            axios.post(
                `${URL}/g/postMove`,
                {
                    gameId,
                    move: moveData,
                    fen: newFen,
                }
            ).catch((error) => {
                console.error(
                    'Save move error:',
                    error
                );
            });

            return true;

        } catch (error) {
            console.error('Move error:', error);
            return false;
        }
    };

    // Highlight possible moves.
    // react-chessboard v5 passes { square, piece }.
    const onMouseOverSquare = ({ square } = {}) => {
        if (
            typeof square !== 'string' ||
            !/^[a-h][1-8]$/.test(square)
        ) {
            setSquareStyles({});
            return;
        }

        const chess = chessRef.current;

        const possibleMoves = chess.moves({
            square,
            verbose: true,
        });

        const styles = {};

        possibleMoves.forEach((move) => {
            styles[move.to] = {
                background:
                    'radial-gradient(circle, #b5e48c 38%, transparent 40%)',
                borderRadius: '50%',
            };
        });

        setSquareStyles(styles);
    };

    // Clear highlighted squares.
    const onMouseOutSquare = () => {
        setSquareStyles({});
    };

    // Redirect to login.
    useEffect(() => {
        if (redirectToLogin) {
            navigate('/login', {
                state: {
                    from: location.pathname,
                    message: 'Login to play the game',
                },
                replace: true,
            });
        }
    }, [
        redirectToLogin,
        navigate,
        location.pathname,
    ]);

    if (isLoading) {
        return (
            <div className="Spinner">
                <Spinner
                    animation="border"
                    variant="primary"
                />
            </div>
        );
    }

    if (isLobbyFull) {
        return (
            <Alert variant="warning">
                Lobby is already full and game is started.
                Create new game to play with friends.
            </Alert>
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
                    <Modal.Title>
                        {matchStatus}
                    </Modal.Title>
                </Modal.Header>
            </Modal>

            <div id="wrapper">

                {/* Left sidebar */}
                <div id="left-sidebar-wrapper">

                    <Table
                        striped
                        bordered
                        hover
                        variant="dark"
                    >
                        <tbody>
                            {inCheck && (
                                <tr>
                                    <td
                                        colSpan="2"
                                        id="in-check-text"
                                    >
                                        {turn.charAt(0).toUpperCase() +
                                            turn.slice(1)}{' '}
                                        in Check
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
                                    <td id="win-status">
                                        You Won
                                    </td>
                                ) : (
                                    <td id="lose-status">
                                        {matchStatus}
                                    </td>
                                )}
                            </tr>
                        </tbody>
                    </Table>

                    <div id="game-link-container">
                        <h6>
                            Share this link to anyone to play
                        </h6>

                        <textarea
                            className="form-control"
                            id="game-link"
                            value={window.location.href}
                            disabled
                            readOnly
                        />

                        <button
                            className="btn btn-light"
                            id="copy-button"
                            onClick={() => {
                                navigator.clipboard.writeText(
                                    window.location.href
                                );
                            }}
                        >
                            Copy link
                        </button>
                    </div>
                </div>

                {/* Chessboard */}
                <div id="chessboard-wrapper">

                    <div id="player-information-opponent">
                        {opponentDetails.username !== '' ? (
                            <>
                                <div>
                                    Username: {opponentDetails.username}
                                </div>

                                <div>
                                    Rating: {opponentDetails.rating}
                                </div>
                            </>
                        ) : (
                            <div>
                                Waiting for opponent to Join...
                            </div>
                        )}
                    </div>

                    <div id="chessboard">
                        <Chessboard
                            options={{
                                id: 'multiplayer-chessboard',

                                position: fen,

                                boardOrientation:
                                    playerColor || 'white',

                                boardStyle: {
                                    width: '550px',
                                },

                                allowDragging:
                                    Boolean(playerColor) &&
                                    turn === playerColor &&
                                    matchStatus === 'Ongoing',

                                onPieceDrop: handleMove,

                                onMouseOverSquare:
                                    onMouseOverSquare,

                                onMouseOutSquare:
                                    onMouseOutSquare,

                                squareStyles: squareStyles,

                                lightSquareStyle: {
                                    backgroundColor: 'AliceBlue',
                                },

                                darkSquareStyle: {
                                    backgroundColor: '#007f5f',
                                },
                            }}
                        />
                    </div>

                    <div id="player-information-you">
                        <div>
                            Username:{' '}
                            {User?.user?.username || 'Unknown'}
                        </div>

                        <div>
                            Rating:{' '}
                            {User?.user?.rating ?? 'Unknown'}
                        </div>
                    </div>
                </div>

                {/* Move history */}
                <div id="right-sidebar-wrapper">

                    <div id="moves-table-container">

                        <Table
                            striped
                            bordered
                            hover
                            variant="dark"
                        >
                            <thead>
                                <tr>
                                    <th
                                        colSpan="2"
                                        id="moves-header"
                                    >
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

            {/* Move sound */}
            <audio className="audio-element">
                <source
                    type="audio/mp3"
                    src={chess_move_sound}
                />
            </audio>
        </div>
    );
}

export default Game;
