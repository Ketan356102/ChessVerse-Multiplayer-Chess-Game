import React, { useContext, useState } from "react";
import axios from "axios"
import { useNavigate } from "react-router-dom";

import UserContext from "../Context/UserContext";
import { URL } from "./Utils/config";
import ChessBG from "../assets/chess_bg_1.jpg";

function Home() {
    const navigate = useNavigate();
    const User = useContext(UserContext);

    const [isLoading, setIsLoading] = useState(false);
    const [error , setError] = useState('');

    const handleFriendsGame = async () => {
        const res = await axios.post(`${URL }/g/create`, { id: User.user.id, fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1' });
        navigate(`/g/${res.data.gameId}`);
    } 

    const handleComputerGame = async () => {
        navigate('/g/computer');
    }
    
    return (
        <div id="home-page-container" style={{backgroundImage: `url(${ChessBG})`}}>
            <div id = "home-left-side">
                <div id="home-left-button">
                    <button type="submit" onClick={handleFriendsGame} className="btn btn primary btn-lg play-game-button">Play with Friends</button>
                </div>
            </div>
            <div id="vertical-line"></div>
            <div id="home-right-side">
                <div id="home-right-button">
                    <button type="submit" onClick={handleComputerGame} className="btn btn-primary btn-lg play-game-button">Play Against Computer</button>
                </div>
            </div>
        </div>
    )
}

export default Home;