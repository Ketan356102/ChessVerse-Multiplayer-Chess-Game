
import axios from 'axios';
import React, { useContext, useEffect, useState } from 'react';
import { Alert, Spinner, Table } from 'react-bootstrap';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { URL } from '../Utils/config';
import UserContext from '../../Context/UserContext';

function MatchHistory() {
    const [user, setUser] = useState({ matches: [] });
    const [isLoading, setIsLoading] = useState(true);
    const [validUser, setValidUser] = useState(false);

    const User = useContext(UserContext);
    const navigate = useNavigate();
    const { userId } = useParams();

    useEffect(() => {
        const controller = new AbortController();

        const fetchData = async () => {
            try {
                const res = await axios.get(
                    `${URL}/u/getUserWithMatches`,
                    {
                        params: { userId },
                        signal: controller.signal,
                    }
                );

                if (controller.signal.aborted) return;

                // Latest match first.
                const userData = {
                    ...res.data,
                    matches: [...(res.data.matches || [])].reverse(),
                };

                setUser(userData);
                setValidUser(true);
            } catch (error) {
                if (!axios.isCancel(error)) {
                    console.error('Error fetching match history:', error);
                    setValidUser(false);
                }
            } finally {
                if (!controller.signal.aborted) {
                    setIsLoading(false);
                }
            }
        };

        fetchData();

        return () => {
            controller.abort();
        };
    }, [userId]);

    if (isLoading) {
        return (
            <div className="Spinner">
                <Spinner animation="border" variant="primary" />
            </div>
        );
    }

    if (!validUser) {
        return <Alert variant="warning">404 User Not Found</Alert>;
    }

    const isOwnProfile = String(User?.user?.id) === String(userId);

    return (
        <div className="profile-container">

            <div>
                <ul className="nav nav-tabs">

                    <li className="nav-item">
                        <Link className="nav-link" to={`/u/${userId}`}>
                            View Profile
                        </Link>
                    </li>

                    <li className="nav-item">
                        <Link
                            className="nav-link active profile-active-tab"
                            aria-current="page"
                            to={`/u/${userId}/matches`}
                        >
                            Match History
                        </Link>
                    </li>

                    {isOwnProfile && (
                        <li className="nav-item">
                            <Link
                                className="nav-link"
                                to="/u/updateProfile"
                            >
                                Update Profile
                            </Link>
                        </li>
                    )}

                </ul>
            </div>

            <div id="match-history-container">

                <Table striped bordered hover>
                    <thead>
                        <tr>
                            <th>Index</th>
                            <th>Opponent</th>
                            <th>Time</th>
                            <th>Status</th>

                            {isOwnProfile && (
                                <th>Goto Match</th>
                            )}
                        </tr>
                    </thead>

                    <tbody>
                        {user.matches.map((match, index) => {

                            let status = '';

                            if (match.winner === '') {
                                status = 'Not Finished';
                            } else if (match.winner === 'draw') {
                                status = 'draw';
                            } else {
                                if (
                                    (match.winner === 'white' &&
                                        String(match.whitePlayer._id) === String(userId)) ||
                                    (match.winner === 'black' &&
                                        String(match.blackPlayer._id) === String(userId))
                                ) {
                                    status = 'Won';
                                } else {
                                    status = 'Lose';
                                }
                            }

                            const opponent =
                                String(match.whitePlayer._id) === String(userId)
                                    ? match.blackPlayer.username
                                    : match.whitePlayer.username;

                            return (
                                <tr key={match._id}>
                                    <td>{index}</td>

                                    <td>{opponent}</td>

                                    <td>
                                        {match.createdAt
                                            .substr(0, 16)
                                            .replace('T', ' | ')}
                                    </td>

                                    <td>{status}</td>

                                    {isOwnProfile && (
                                        <td>
                                            <button
                                                className="btn btn-dark"
                                                onClick={() =>
                                                    navigate(`/g/${match._id}`)
                                                }
                                            >
                                                GO
                                            </button>
                                        </td>
                                    )}
                                </tr>
                            );
                        })}
                    </tbody>
                </Table>

            </div>
        </div>
    );
}

export default MatchHistory;
