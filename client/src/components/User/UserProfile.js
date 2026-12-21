
import axios from 'axios';
import React, { useContext, useEffect, useState } from 'react';
import { Alert, Spinner } from 'react-bootstrap';
import { Link, useParams } from 'react-router-dom';
import { URL } from '../Utils/config';
import { Line } from 'react-chartjs-2';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend
} from 'chart.js';
import UserContext from '../../Context/UserContext';
import ChessBG from '../../assets/chess_bg_1.jpg';

ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend
);

function UserProfile() {
    const [user, setUser] = useState({});
    const [isLoading, setIsLoading] = useState(true);
    const [validUser, setValidUser] = useState(false);
    const [data, setData] = useState({
        labels: [],
        datasets: []
    });

    const User = useContext(UserContext);
    const { userId } = useParams();

    // User rating graph options.
    const options = {
        responsive: true,
        scales: {
            x: {
                ticks: {
                    display: false
                }
            }
        }
    };

    useEffect(() => {
        const controller = new AbortController();

        const fetchData = async () => {
            try {
                const res = await axios.get(`${URL}/u/getUserWithMatches`, {
                    params: { userId: userId },
                    signal: controller.signal
                });

                // Calculate the rating from match history.
                // Starting rating is 1000.
                let rating = 1000;
                let height = [rating];
                let matchData = [''];

                for (let i = 0; i < res.data.matches.length; i++) {
                    // If match has not finished, continue.
                    if (res.data.matches[i].winner === '') continue;

                    // Get opponent name to show in rating graph.
                    let opponent = '';

                    if (res.data.matches[i].blackPlayer._id == userId) {
                        opponent = res.data.matches[i].whitePlayer.username;
                    } else {
                        opponent = res.data.matches[i].blackPlayer.username;
                    }

                    // Increase rating by 50 for a win or decrease by 50 for a loss.
                    if (res.data.matches[i].winner === 'white') {
                        if (res.data.matches[i].whitePlayer._id == userId) {
                            rating += 50;
                        } else {
                            rating -= 50;
                        }
                    } else if (res.data.matches[i].winner === 'black') {
                        if (res.data.matches[i].blackPlayer._id == userId) {
                            rating += 50;
                        } else {
                            rating -= 50;
                        }
                    } else if (res.data.matches[i].winner === 'draw') {
                        // No rating change for a draw.
                    }

                    height.push(rating);

                    // Format opponent name and match time.
                    matchData.push(
                        'Vs ' + opponent + '\n' +
                        res.data.matches[i].createdAt.substr(0, 16).replace('T', ' | ')
                    );
                }

                setData({
                    labels: matchData,
                    datasets: [
                        {
                            label: 'Rating',
                            data: height,
                            backgroundColor: 'rgba(147, 50, 158, 0.4)',
                            borderColor: 'rgba(255, 0, 92, 0.5)',
                        },
                    ],
                });

                setUser(res.data);
                setValidUser(true);

            } catch (error) {
                if (error.name !== 'CanceledError' && error.name !== 'AbortError') {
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
            <div className='Spinner'>
                <Spinner animation='border' variant='primary' />
            </div>
        );
    }

    if (!validUser) {
        return <Alert variant='warning'>404 User Not Found</Alert>;
    }

    return (
        <div className='profile-container'>
            <div>
                <ul className='nav nav-tabs'>
                    <li className='nav-item'>
                        <Link
                            className='nav-link active profile-active-tab'
                            aria-current='page'
                            to={`/u/${userId}`}
                        >
                            View Profile
                        </Link>
                    </li>

                    <li className='nav-item'>
                        <Link className='nav-link' to={`/u/${userId}/matches`}>
                            Match History
                        </Link>
                    </li>

                    {String(userId) === String(User?.user?.id) && (
                        <li className='nav-item'>
                            <Link className='nav-link' to='/u/updateProfile'>
                                Update Profile
                            </Link>
                        </li>
                    )}
                </ul>
            </div>

            <div id='profile-sub-container'>
                <div id='profile-user-detail'>
                    <div id='profile-picture-container'>
                        <img src={ChessBG} alt='user profile pic' />
                    </div>

                    <div id='profile-username-rating'>
                        <div id='profile-username'>
                            Username: {user.username}
                        </div>

                        <div id='profile-rating'>
                            Rating: {user.rating}
                        </div>
                    </div>
                </div>

                <div id='user-graph-container'>
                    <Line data={data} options={options} />
                </div>
            </div>
        </div>
    );
}

export default UserProfile;
