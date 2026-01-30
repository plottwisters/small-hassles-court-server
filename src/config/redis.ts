import { createClient, RedisClientType } from "redis";
import { config } from "./index";

let client: RedisClientType | null = createClient({
    url: `redis://localhost:${config.REDIS_PORT}`
});

client.on('error', err => {
    console.error('REDIS', err);
});

client.connect();

export default client;