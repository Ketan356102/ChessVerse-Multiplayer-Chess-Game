
import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { Alert, Spinner } from 'react-bootstrap';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { URL } from '../Utils/config'
import UserContext from '../../Context/UserContext';
import ChessBG from '../../assets/chess_bg_1.jpg';

function Login() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const navigate = useNavigate();
    const location = useLocation();
    const User = useContext(UserContext);

    useEffect(() => {
        // Check if redirected from another component with an error message.
        if (location.state && location.state.message) {
            setError(location.state.message);
        }

        // Check if the user's email has been confirmed.
        if (
            new URLSearchParams(location.search).get('EmailConfirmedRedirect') === 'true'
        ) {
            setMessage('Your Email address is confirmed successfully. Now login to continue');
        }
    }, [location.state, location.search]);

    const handleSubmit = async (e) => {
        e.preventDefault();

        setIsLoading(true);

        try {
            const res = await axios.post(`${URL}/u/login`, {
                email: email,
                password: password,
            });

            setIsLoading(false);

            // Set the user data in UserContext.
            User.setUser({
                id: res.data.id,
                username: res.data.username,
                rating: res.data.rating,
                isValid: true,
            });

            localStorage.setItem('token', res.data.token);

            // Redirect to the previous page or home page.
            if (location.state && location.state.from) {
                navigate(location.state.from, { replace: true });
            } else {
                navigate('/', { replace: true });
            }
        } catch (error) {
            if (error.response && error.response.data) {
                setError(error.response.data.error);
            }

            setIsLoading(false);
        }
    };

    return (
        <div style={{ backgroundImage: `url(${ChessBG})`, height: '100%' }}>
            <div className='card col-lg-3 login-form'>
                {message !== '' && <Alert variant='success'>{message}</Alert>}
                {error !== '' && <Alert variant='danger'>{error}</Alert>}

                <form onSubmit={handleSubmit}>
                    <div className='form-group'>
                        <label htmlFor='email'>Email Address</label>
                        <input
                            type='email'
                            className='form-control'
                            id='email'
                            aria-describedby='emailHelp'
                            placeholder='Enter Email'
                            onChange={(e) => setEmail(e.target.value)}
                        />
                    </div>

                    <div className='form-group'>
                        <label htmlFor='password'>Password</label>
                        <input
                            type='password'
                            className='form-control'
                            id='password'
                            placeholder='Password'
                            onChange={(e) => setPassword(e.target.value)}
                        />
                    </div>

                    <div>
                        <Link to='/resetPassword'>Forgot password?</Link>
                    </div>

                    <div className='LoginButton'>
                        <div>
                            <button
                                type='submit'
                                className='btn btn-primary'
                                disabled={isLoading}
                            >
                                Login
                            </button>
                        </div>

                        {isLoading && (
                            <div className='LoginSpinner'>
                                <Spinner animation='border' variant='primary' />
                            </div>
                        )}
                    </div>

                    <div>
                        Don't have an account? <Link to='/register'>Register Now</Link>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default Login;
