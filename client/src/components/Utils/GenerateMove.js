import { Chess }  from "chess.js";

let chess;

const INF = 99999999;

let pieceValue = [];

pieceValue['p'] = 100;
pieceValue['n'] = 300;
pieceValue['b'] = 300;
pieceValue['r'] = 300;
pieceValue['q'] = 300;
pieceValue['k'] = 20000;

pieceValue['P'] = 100;
pieceValue['N'] = 300;
pieceValue['B'] = 300;
pieceValue['R'] = 500;
pieceValue['Q'] = 900;
pieceValue['K'] = 20000;

let positionWeightWhite = [];
positionWeightWhite['p'] = [
    [0, 0, 0, 0, 0, 0, 0, 0],
    [50, 50, 50, 50, 50, 50, 50, 50],
    [10, 10, 20, 30, 30, 20, 10, 10],
    [5, 5, 10, 25, 25, 10, 5, 5],
    [0, 0, 0, 20, 20, 0, 0, 0],
    [5, -5, -10, 0, 0, -10, -5, 5],
    [5, 10, 10, -20, -20, 10, 10, 5],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
];

positionWeightWhite['n'] = [
    [-50, -40, -30, -30, -30, -30, -40, -50],
    [-40, -20, 0, 0, 0, 0, -20, -40],
    [-30, 0, 10, 15, 15, 10, 0, -30],
    [-30, 5, 15, 20, 20, 15, 5, -30],
    [-30, 0, 15, 20, 20, 15, 0, -30],
    [-30, 5, 10, 15, 15, 10, 5, -30],
    [-40, -20, 0, 5, 5, 0, -20, -40],
    [-50, -40, -30, -30, -30, -30, -40, -50],
];

positionWeightWhite['b'] = [
    [-20, -10, -10, -10, -10, -10, -10, -20],
    [-10, 0, 0, 0, 0, 0, 0, -10],
    [-10, 0, 5, 10, 10, 5, 0, -10],
    [-10, 5, 5, 10, 10, 5, 5, -10],
    [-10, 0, 10, 10, 10, 10, 0, -10],
    [-10, 10, 10, 10, 10, 10, 10, -10],
    [-10, 5, 0, 0, 0, 0, 5, -10],
    [-20, -10, -10, -10, -10, -10, -10, -20],
];

positionWeightWhite['r'] = [
    [0, 0, 0, 0, 0, 0, 0, 0],
    [5, 10, 10, 10, 10, 10, 10, 5],
    [-5, 0, 0, 0, 0, 0, 0, -5],
    [-5, 0, 0, 0, 0, 0, 0, -5],
    [-5, 0, 0, 0, 0, 0, 0, -5],
    [-5, 0, 0, 0, 0, 0, 0, -5],
    [-5, 0, 0, 0, 0, 0, 0, -5],
    [0, 0, 0, 5, 5, 0, 0, 0],
];

positionWeightWhite['q'] = [
    [-20, -10, -10, -5, -5, -10, -10, -20],
    [-10, 0, 0, 0, 0, 0, 0, -10],
    [-10, 0, 5, 5, 5, 5, 0, -10],
    [-5, 0, 5, 5, 5, 5, 0, -5],
    [0, 0, 5, 5, 5, 5, 0, -5],
    [-10, 5, 5, 5, 5, 5, 0, -10],
    [-10, 0, 5, 0, 0, 0, 0, -10],
    [-20, -10, -10, -5, -5, -10, -10, -20],
];

positionWeightWhite['k'] = [
    [-30, -40, -40, -50, -50, -40, -40, -30],
    [-30, -40, -40, -50, -50, -40, -40, -30],
    [-30, -40, -40, -50, -50, -40, -40, -30],
    [-30, -40, -40, -50, -50, -40, -40, -30],
    [-20, -30, -30, -40, -40, -30, -30, -20],
    [-10, -20, -20, -20, -20, -20, -20, -10],
    [20, 20, 0, 0, 0, 0, 20, 20],
    [20, 30, 10, 0, 0, 10, 30, 20],
];

positionWeightWhite['k_end'] = [
    [-50, -40, -30, -20, -20, -30, -40, -50],
    [-30, -20, -10, 0, 0, -10, -20, -30],
    [-30, -10, 20, 30, 30, 20, -10, -30],
    [-30, -10, 30, 40, 40, 30, -10, -30],
    [-30, -10, 30, 40, 40, 30, -10, -30],
    [-30, -10, 30, 40, 40, 30, -10, -30],
    [-30, -30, 0, 0, 0, 0, -30, -30],
    [-50, -30, -30, -30, -30, -30, -30, -50],
];

let positionWeightBlack = positionWeightWhite

for (let i in positionWeightBlack) {
    for(let j=0; j<8; j++) {
        positionWeightBlack[i][j].reverse();
    }
    positionWeightBlack[i].reverse();
}

const evaluteBoard = (maximizingPlayer) => {
    if (chess.isCheckmate()) {
        // if it's checkmate then check which player got checkmate
        // if computer got checkmate then it is not desirable
        // if opponent got checkmate then it is the best position we want
        if (maximizingPlayer) {
            return INF;
        } else {
            return -INF;
        }
    }

    let evalution = 0;
    let fen = chess.fen();

    // from fen notation find get piece detail part.
    let pieces = fen.split(' ')[0];

    // now find the position of all piece and give score accroding to postion.
    let curx = 0,
        cury = 0;
    // if we are in endgame we will evalute king with little bit different values.
    // if number of pieces is low than we define this as endgame.
    let endGame = false,
        pieceCnt = 0;
    for (let i = 0; i < pieces.length; i++) {
        if (pieces[i] in pieceValue) {
            pieceCnt++;
        }
    }
    if (pieceCnt <= 10) endGame = true;

    // now we will evalute board position based on 2 things
    // 1. piece values
    // 2. piece postion values.

    for (let i = 0; i < pieces.length; i++) {
        if (pieces[i] in pieceValue) {
            // if it is lowercase then it is black piece.
            // else it is white pieces.
            if (pieces[i] >= 'a' && pieces[i] <= 'z') {
                evalution += pieceValue[pieces[i]];

                if (endGame && pieces[i] === 'k') {
                    evalution += positionWeightBlack['k_end'][curx][cury];
                } else {
                    evalution += positionWeightBlack[pieces[i]][curx][cury];
                }
            } else {
                evalution -= pieceValue[pieces[i]];

                if (endGame && pieces[i] === 'k') {
                    evalution += positionWeightWhite['k_end'][curx][cury];
                } else {
                    evalution -= positionWeightWhite[pieces[i].toLowerCase()][curx][cury];
                }
            }
        } else {
            // if we encounter '/' then it measn that we reached the end of the row.
            if (pieces[i] === '/') {
                // go to the next row on chess board.
                curx++;
                cury = 0;
            } else {
                // if it is number then jump position on board in current row by that number.
                cury += parseInt(pieces[i]);
            }
        }
    }

    return evalution;
};

const minimax = (depth, alpha, beta, maximizingPlayer) => {
    if (depth === 0 || chess.isGameOver()) {
        return [evaluteBoard(!maximizingPlayer), null];
    }

    const moves = chess.moves({ verbose: true });

    for (let i = moves.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [moves[i], moves[j]] = [moves[j], moves[i]];
    }

    if(maximizingPlayer) {
        let maxEvalution = -INF;
        let move = null;
        for (let i = 0; i < moves.length; i++) {
            chess.move(moves[i]);
            let res = minimax(depth -1, alpha, beta, !maximizingPlayer);
            if (maxEvalution < res[0]) {
                maxEvalution = res[0];
                move = moves[i];
            }

            alpha = Math.max(alpha, res[0]);
            chess.undo();

            if (beta <= alpha) {
                break;
            }
        }
        return [maxEvalution, move];
    } else {
        let minEvalution = INF;
        let move = null;
        for (let i =0; i < moves.length; i++) {
            chess.move(moves[i]);
            let res = minimax(depth - 1, alpha, beta, !maximizingPlayer);
            if (minEvalution > res[0]) {
                minEvalution = res[0];
                move = moves[i];
            }
            beta = Math.min(beta, res[0]);
            chess.undo();

            if (beta <= alpha) {
                break;
            }
        }
        return [minEvalution, move];
    }
};
/* 
old data
depth       milliseconds
  1       9.725000010803342   23.674999989452772   30.530000003636815  11.014999996405095   14.455000011366792 
  3       118.61499999940861  211.57500000845175   220.89499999128748  486.86500001349486  320.6800000043586   174.93500000273343 950.2199999988079 1114.690000002156  1316.5449999942211  2170.0399999972433  1643.1749999901513  2118.000000002212  232.4499999958789 691.5900000021793 194.4999999977881 .... then most of is around 50ms     
  4       971.0400000039954   1037.9499999980908   1667.780000003404   2699.159999989206  1992.5700000021607   3732.140000007348  9526.230000003125 5469.129999997676  3829.830000002403   33861.92000001029   3527.0000000018626  9804.919999995036  9804.919999995036 2311.1449999996694 3807.394999996177 3014.884999996866  6488.115000000107 5849.965000001248 38767.55000000412  6834.484999999404  4239.4899999926565  4217.980000001262  6130.514999997104  6226.27499999362   11804.290000000037 
*/

export const GenerateMove = (fen) => {
    chess = new Chess(fen);

    const depth = 3;

    const result = minimax(depth, -INF, INF, true);

    return result[1];
};
