import { initSockets } from "@config/sockets";

async function startServer() {
    initSockets();
}

startServer().catch(err => {
    console.error(err); 
    process.exit(1)
});