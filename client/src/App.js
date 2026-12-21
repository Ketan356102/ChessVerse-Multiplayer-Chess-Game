import { BrowserRouter, Routes, Route } from 'react-router-dom';
import axios from 'axios';
import LandingPage from './components/LandingPage';
import 'bootstrap/dist/css/bootstrap.min.css';
import "./styles.css";
import Header from './components/Header';
import Login from './components/Auth/Login';
import Register from './components/Auth/Register';
import NewPassword from './components/Auth/NewPassword';
import ResetPassword from './components/Auth/ResetPassword';
import Computer from './components/Game/Computer';
import LeaderBoard from './components/Game/LeaderBoard';
import Game from './components/Game/Game';
import UserProfile from './components/User/UserProfile';
import UpdateProfile from './components/User/UpdateProfile';
import MatchHistory from './components/User/MatchHistory';
import UserContext from './Context/UserContext';
import { useEffect, useState } from 'react';
import { URL } from './components/Utils/config';
import { Spinner } from 'react-bootstrap';

function App() {
  const [user , setUser] = useState({
    isValid: false,
    id: undefined,
    username: undefined,
    rating: undefined,
  });
  const [isLoading , setIsLoading] = useState(true);

  useEffect(() => {
    const checkLoggingStatus = async () => {
        try {
            const token = localStorage.getItem('token');
            const response = await axios.post(`${URL}/u/verifyToken`,{ token: token });
            if (response.data.isValid) {
                setUser((user) =>({
                    isValid: response.data.isValid,
                    id: response.data.id,
                    username: response.data.username,
                    rating: response.data.rating,
                }));
            }
            setIsLoading(false);
        } catch (error) {
            setIsLoading(false);
        }
    };
    checkLoggingStatus();
  }, []);

  if (isLoading) {
    return (
        <div className='Spinner'>
            <Spinner animation='border'variant='primary' />
        </div>
    );
  }
    return (
        <div id="app-container">
            <BrowserRouter>
            <UserContext.Provider value={{ user: user, setUser: setUser }}>
            <Header />
                <Routes>
                    <Route
                        path="/"
                        element={<LandingPage />}
                    />
                    <Route  
                      path="/login"
                      element={<Login />}
                    />
                    <Route path ="/register" element={<Register />}/>
                    <Route path="/reset/:resetToken" element={<NewPassword />} />
                    <Route path="/resetPassword" element={<ResetPassword />} />
                    <Route path="/g/computer" element={<Computer />} />
                    <Route path="/g/:gameId" element={<Game />} />
                    <Route path="/g/leaderboard" element={<LeaderBoard />} />
                    <Route path="/u/updateProfile" element={<UpdateProfile />} />
                    <Route path="/u/:userId" element={<UserProfile />} />
                    <Route path="/u/:userId/matches" element={<MatchHistory />} />
                    <Route path="*" element={<h2>404 Page not found</h2>} />
                </Routes>
                </UserContext.Provider>
            </BrowserRouter>
        </div>
    );
};

export default App;