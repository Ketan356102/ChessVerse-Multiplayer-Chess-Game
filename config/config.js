let SERVER_URL, CLIENT_URL;

if(!process.env.NODE_ENV || process.env.NODE_ENV === 'development') {
    SERVER_URL = 'http://localhost:5000';
    CLIENT_URL = 'http://localhost:3000';
} else {
    SERVER_URL = "";
    CLIENT_URL = "";
}

export { SERVER_URL, CLIENT_URL };