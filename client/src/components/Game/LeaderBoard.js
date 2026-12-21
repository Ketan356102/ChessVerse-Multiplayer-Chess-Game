
import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Spinner, Table, Alert } from 'react-bootstrap';
import { URL } from '../Utils/config';
import { Link } from 'react-router-dom';
import ChessBG from '../../assets/chess_bg_1.jpg';

function LeaderBoard() {
    const [users, setUsers] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const controller = new AbortController();

        const getTopUsers = async () => {
            try {
                const res = await axios.get(`${URL}/g/topUsers`, {
                    signal: controller.signal,
                });

                setUsers(res.data.users);
            } catch (error) {
                if (!axios.isCancel(error)) {
                    console.error('Leaderboard error:', error);
                    setError('Unable to load leaderboard. Please try again.');
                }
            } finally {
                if (!controller.signal.aborted) {
                    setIsLoading(false);
                }
            }
        };

        getTopUsers();

        return () => {
            controller.abort();
        };
    }, []);

    if (isLoading) {
        return (
            <div className="Spinner">
                <Spinner animation="border" variant="primary" />
            </div>
        );
    }

    return (
        <div
            style={{
                backgroundImage: `url(${ChessBG})`,
                height: '100%',
            }}
        >
            <div id="leaderboard-container">

                {error && (
                    <Alert variant="danger">
                        {error}
                    </Alert>
                )}

                {!error && (
                    <Table striped bordered hover variant="dark">
                        <thead>
                            <tr>
                                <th>Rank</th>
                                <th>Username</th>
                                <th>Rating</th>
                            </tr>
                        </thead>

                        <tbody>
                            {users.length > 0 ? (
                                users.map((user, index) => (
                                    <tr key={user._id}>
                                        <td>{index + 1}</td>

                                        <td>
                                            <Link
                                                to={`/u/${user._id}`}
                                                style={{
                                                    color: 'white',
                                                    fontWeight: 'bold',
                                                }}
                                            >
                                                {user.username}
                                            </Link>
                                        </td>

                                        <td>{user.rating}</td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="3" className="text-center">
                                        No users found.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </Table>
                )}
            </div>
        </div>
    );
}

export default LeaderBoard;
