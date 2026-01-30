import { createServer } from "http";
import { Server } from 'socket.io';
import app from './express';

import { config } from './index';
import { handlePlayerConnection, handlePlayerDisconnection } from "@app/Player";

const server = createServer(app);
const io = new Server(server, {
    cors: {
        origin: ['http://localhost:5173', 'http://app.localhost:5173'],
        credentials: true
    }
});

export function initSockets() {

    io.on('connect', handlePlayerConnection);

    server.listen(config.PORT_NUMBER);
}


export default io;