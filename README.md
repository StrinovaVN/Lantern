# 🔦 Lantern: Illuminate Your Discord Presence with Real-Time API and WebSocket

Lantern exposes monitored Discord users' presence, activities and public key-value storage through REST and GraphQL. Use the WebSocket API to receive updates as they happen.

While Lantern is ready to use out-of-the-box without the need for any deployment, it also offers the flexibility for self-hosting with minimal setup. Enjoy seamless integration and real-time updates with Lantern.

> [!NOTE]
> This version has been customized to better suit other projects in the future.
> Original version by: [DiscordPlace](https://github.com/discordplace/lantern)

---

## Table of Contents

- [API Docs](#api-docs)
  - [Rate limits and authentication](#rate-limits-and-authentication)
  - [GraphQL](#graphql)
  - [**GET** `/api/v1/users`](#get-apiv1users)
  - [**GET** `/api/v1/users/:id`](#get-apiv1usersid)
  - [WebSocket](#websocket)
- [KV Storage](#kv-storage)
  - [Use cases](#use-cases)
  - [Limits](#limits)
  - [WebSocket](#websocket-1)
  - [RESTful API](#restful-api)
    - [**GET** `/api/v1/users/:user_id/storage`](#get-apiv1usersuser_idstorage)
    - [**DELETE** `/api/v1/users/:user_id/storage`](#delete-apiv1usersuser_idstorage-requires-authorization-header)
    - [**GET** `/api/v1/users/:user_id/storage/:key`](#get-apiv1usersuser_idstoragekey)
    - [**PUT** `/api/v1/users/:user_id/storage/:key`](#put-apiv1usersuser_idstoragekey-requires-authorization-header)
    - [**PATCH** `/api/v1/users/:user_id/storage/:key`](#patch-apiv1usersuser_idstoragekey-requires-authorization-header)
    - [**DELETE** `/api/v1/users/:user_id/storage/:key`](#delete-apiv1usersuser_idstoragekey-requires-authorization-header)
- [Self-Hosting](#self-hosting)
- [Contributing](#contributing)
- [Help](#help)
- [License](#license)

---

## API Docs

| Interface | Where to use it |
| --- | --- |
| REST | Browse [OpenAPI docs](https://lantern.strinovavn.com/docs), download [`/docs/json`](https://lantern.strinovavn.com/docs/json), or read [openapi.json](openapi.json). |
| GraphQL | Open [Playground](https://lantern.strinovavn.com/graphql) in a browser. Send queries to `POST /graphql` on the same host. |
| WebSocket | Connect to `wss://lantern.strinovavn.com/socket` for real-time events. |

### Rate limits and authentication

REST, GraphQL and the documentation pages share one HTTP request limit per client
IP per server process. The default is **1 request per second**. On `429 Too Many
Requests`, the body is `{"error":"Too many requests."}`. Wait the number of
seconds in `Retry-After` (currently `1`) before trying again. WebSocket
connections to `/socket` are exempt.

Public reads need no credentials. Each header has a separate purpose:

| Header | Credential | Effect |
| --- | --- | --- |
| `X-Access-Key` | Server `ACCESS_KEY` | Required for `GET /api/v2/bans` and `GET /api/v2/timeouts`. These requests still count toward the limit. |
| `X-Rate-Limit-Key` | Server `RATE_LIMIT_KEY` | Bypasses the HTTP limit only. It grants no access to protected endpoints. |
| `Authorization` | User's raw KV token | Required for storage writes. |

Send both keys to query moderation endpoints without using the IP quota:

```bash
curl http://localhost:3003/api/v2/bans \
  -H "X-Access-Key: $ACCESS_KEY" \
  -H "X-Rate-Limit-Key: $RATE_LIMIT_KEY"
```

### GraphQL

#### Run a query in Playground

Open [GraphQL Playground](https://lantern.strinovavn.com/graphql) or your local
`/graphql`. Paste **one GraphQL block at a time** into the left editor and
click **▶** (Ctrl+Enter). Start with this query, which needs no variables:

```graphql
query Count {
  monitoredUserCount
}
```

To look up a user's presence and public storage, replace the example ID with
a monitored Discord user's ID. Keep the quotes around the 17–19 digit ID.

```graphql
query Presence {
  user(id: "123456789012345678") {
    metadata {
      id
      username
      avatar
      avatar_url
      banner
      banner_url
    }
    status
    active_platforms {
      desktop
      mobile
      web
    }
    storage {
      key
      value
    }
  }
}
```

In REST, GraphQL and WebSocket metadata, `avatar` and `banner` are Discord
image hashes. Use `avatar_url` and `banner_url` to display the images.
Both banner fields are `null` when the user has no banner image.

`"user": null` means the ID is not monitored. An invalid ID returns
`BAD_USER_INPUT`. If you get `429`, wait one second and retry. Playground's
automatic schema requests share the [HTTP limit](#rate-limits-and-authentication).

#### Use variables in Playground

Paste this into the **query editor**:

```graphql
query PresenceById($id: ID!) {
  user(id: $id) {
    metadata { username }
    status
  }
}
```

Open **Query Variables** below the editor and paste only this JSON there
before running the query:

```json
{ "id": "123456789012345678" }
```

#### Send a request over HTTP

For `POST /graphql` with `Content-Type: application/json`, send the query and
variables together in the JSON request body. This wrapper is for HTTP clients,
not the Playground editor.

```json
{
  "query": "query Presence($id: ID!) { monitoredUserCount user(id: $id) { metadata { username } status active_platforms { desktop mobile web } storage { key value } } }",
  "variables": { "id": "123456789012345678" }
}
```

Storage writes and moderation are available via REST.

#### GET `/api/v1/users`

Retrieve the data of users with the specified IDs.

##### Parameters

| Name | Type | Description |
| ---- | ---- | ----------- |
| `user_ids` | string | The IDs of the users to retrieve. |

> [!NOTE]
>
> - The `user_ids` parameter should be an array of user IDs. You should include this parameter multiple times for each user ID you want to retrieve.
> - The maximum number of user IDs you can retrieve at once is 50.
> - Example: `?user_ids=123456789012345678&user_ids=234567890123456789`

##### Response

<details>
<summary>
  Example Response
</summary>
  
  ```json
  [
    {
      // User metadata object
      "metadata": {
        "id": "123456789012345678",
        "username": "example",
        "discriminator": "0",
        "global_name": "example",
        "avatar": "abcdef1234567890",
        "avatar_url": "https://cdn.discordapp.com/avatars/123456789012345678/abcdef1234567890.webp",
        "display_avatar_url": "https://cdn.discordapp.com/avatars/123456789012345678/abcdef1234567890.webp",
        "banner": "fedcba0987654321",
        "banner_url": "https://cdn.discordapp.com/banners/123456789012345678/fedcba0987654321.webp",
        "bot": false,
        "flags": {
          "human_readable": ["Staff"],
          "bitfield": 1
        },
        "monitoring_since": {
          "unix": 1620000000,
          "raw": "2021-05-03T00:00:00.000Z"
        }
      },
      // Active platforms object with current Spotify track
      "active_platforms": {
        "desktop": "online",
        "mobile": "offline",
        "web": "offline",
        "spotify": {
          "track_id": "abcdef1234567890",
          "song": "example",
          "artist": "example",
          "album": "example",
          "album_cover": "https://i.scdn.co/image/abcdef1234567890",
          "start_time": {
            "unix": 1620000000,
            "raw": "2021-05-03T00:00:00.000Z"
          },
          "end_time": {
            "unix": 1620000000,
            "raw": "2021-05-03T00:00:00.000Z"
          },
          "time": {
            "current_human_readable": "00:00",
            "end_human_readable": "00:00"
          }
        }
      },
      // Array of user activities
      "activities": [
        {
          "id": "abcdef1234567890",
          "name": "example",
          "type": "PLAYING",
          "state": "example",
          "details": "example",
          "application_id": "123456789012345678",
          "created_at": 1620000000,
          "assets": {
            "large_image": {
              "hash": "abcdef1234567890",
              "image_url": "https://cdn.discordapp.com/app-assets/123456789012345678/abcdef1234567890.png",
              "text": "example"
            },
            "small_image": {
              "hash": "abcdef1234567890",
              "image_url": "https://cdn.discordapp.com/app-assets/123456789012345678/abcdef1234567890.png",
              "text": "example"
            }
          },
          "timestamps": {
            "start_time": {
              "unix": 1620000000,
              "raw": "2021-05-03T00:00:00.000Z"
            }
          }
        }
      ],
      // Key-value pairs for the user (if any)
      "storage": {
        "key": "value"
      },
      "server_tag": {
        "guild_id": "987654321098765432",
        "name": "GGEZ",
        "icon_url": "https://cdn.discordapp.com/guild-tag-badges/1234567890123456789/abcdef1234567890.webp"
      },
      "status": "online",
      "last_seen_at": { "unix": null, "raw": null }
    },
    // Additional user objects
  ]
```

</details>

##### GET `/api/v1/users/:id`

Retrieve the data of a user with the specified ID.

###### Parameters

| Name | Type | Description |
| ---- | ---- | ----------- |
| `id` | string | The ID of the user to retrieve. |

##### Response

<details>
<summary>
  Example Response
</summary>

```json
{
  // User metadata object
  "metadata": {
    "id": "123456789012345678",
    "username": "example",
    "discriminator": "0",
    "global_name": "example",
    "avatar": "abcdef1234567890",
    "avatar_url": "https://cdn.discordapp.com/avatars/123456789012345678/abcdef1234567890.webp",
    "display_avatar_url": "https://cdn.discordapp.com/avatars/123456789012345678/abcdef1234567890.webp",
    "banner": null,
    "banner_url": null,
    "bot": false,
    "flags": {
      "human_readable": ["Staff"],
      "bitfield": 1
    },
    "monitoring_since": {
      "unix": 1620000000,
      "raw": "2021-05-03T00:00:00.000Z"
    }
  },
  // Active platforms object with current Spotify track
  "active_platforms": {
    "desktop": "online",
    "mobile": "offline",
    "web": "offline",
    "spotify": {
      "track_id": "abcdef1234567890",
      "song": "example",
      "artist": "example",
      "album": "example",
      "album_cover": "https://i.scdn.co/image/abcdef1234567890",
      "start_time": {
        "unix": 1620000000,
        "raw": "2021-05-03T00:00:00.000Z"
      },
      "end_time": {
        "unix": 1620000000,
        "raw": "2021-05-03T00:00:00.000Z"
      },
      "time": {
        "current_human_readable": "00:00",
        "end_human_readable": "00:00"
      }
    }
  },
  // Array of user activities
  "activities": [
    {
      "id": "abcdef1234567890",
      "name": "example",
      "type": "PLAYING",
      "state": "example",
      "details": "example",
      "application_id": "123456789012345678",
      "created_at": 1620000000,
      "assets": {
        "large_image": {
          "hash": "abcdef1234567890",
          "image_url": "https://cdn.discordapp.com/app-assets/123456789012345678/abcdef1234567890.png",
          "text": "example"
        },
        "small_image": {
          "hash": "abcdef1234567890",
          "image_url": "https://cdn.discordapp.com/app-assets/123456789012345678/abcdef1234567890.png",
          "text": "example"
        }
      },
      "timestamps": {
        "start_time": {
          "unix": 1620000000,
          "raw": "2021-05-03T00:00:00.000Z"
        }
      }
    }
  ],
  // Key-value pairs for the user (if any)
  "storage": {
    "key": "value"
  },
  "server_tag": {
    "guild_id": "987654321098765432",
    "name": "GGEZ",
    "icon_url": "https://cdn.discordapp.com/guild-tag-badges/1234567890123456789/abcdef1234567890.webp"
  },
  "status": "online",
  "last_seen_at": { "unix": null, "raw": null }
}
```

</details>

## WebSocket

The WebSocket connection is available at `wss://lantern.strinovavn.com/socket`.

Once connected, you will receive `Opcode 1: Hello` which will contain `heartbeat_interval` in the data field.

You should set a repeating interval for the time specified in `heartbeat_interval` which should send Opcode 4: Heartbeat on the interval.

You should send `Opcode 2: Initialize` immediately after receiving `Opcode 1: Hello` with the following payload:

<details>
  <summary>
    Subscribe to User
  </summary>
  
  ```json
  {
    "op": 2,
    "d": {
      "user_id": "123456789012345678"
    }
  }
  ```

</details>

<details>
  <summary>
    Subscribe to Multiple Users
  </summary>

  ```json
  {
    "op": 2,
    "d": {
      "user_ids": ["123456789012345678", "234567890123456789"]
    }
  }
  ```

</details>

<details>
  <summary>
    Subscribe to All Users
  </summary>

  ```json
  {
    "op": 2,
    "d": {
      "user_id": "ALL"
    }
  }
  ```

</details>
<br/>

You will receive `Opcode 3: Initialize Acknowledgement` once the server has acknowledged your subscription and this will contain the all data for the user(s) you have subscribed to in the `d` field.

If any user you have subscribed to updates their presence, you will receive `Opcode 6: Presence Update` with the updated data in the `d` field.

If any user you have subscribed leaves the Lantern server, you will receive `Opcode 7: User Left` with the user ID in the `d` field. (when subscribing to multiple users, you will receive this for each user that leaves, if no users are left, you will receive `Opcode 9: Disconnect`)

Additionally, if you want to add or remove a user from your subscription, you can also send `Opcode 12: Subscribe` and `Opcode 14: Unsubscribe` respectively. Note that, if you remove all users from your subscription, you will receive `Opcode 9: Disconnect`.

##### List of Opcodes

| Opcode | Description | Type |
| ------ | ----------- | ---- |
| 1 | HELLO | Server -> Client |
| 2 | INIT | Client -> Server |
| 3 | INIT_ACK | Server -> Client |
| 4 | HEARTBEAT | Client -> Server |
| 5 | HEARTBEAT_ACK | Server -> Client |
| 6 | PRESENCE_UPDATE | Server -> Client |
| 7 | USER_LEFT | Server -> Client |
| 8 | USER_JOINED | Server -> Client |
| 9 | DISCONNECT | Server -> Client |
| 10 | STORAGE_UPDATE | Server -> Client |
| 11 | ERROR | Server -> Client |
| 12 | SUBSCRIBE | Client -> Server |
| 13 | SUBSCRIBE_ACK | Server -> Client |
| 14 | UNSUBSCRIBE | Client -> Server |
| 15 | UNSUBSCRIBE_ACK | Server -> Client |

##### Example Payloads

<details>
  <summary>
    Opcode 1: Hello
  </summary>

  ```json
  {
    "t": "HELLO",
    "op": 1,
    "d": {
      "heartbeat_interval": 10000
    }
  }
  ```

</details>

<details>
  <summary>
    Opcode 2: Initialize
  </summary>

  ```json
  {
    "op": 2,
    "d": {
      "user_id": "123456789012345678"
    }
  }
  ```

</details>

<details>
  <summary>
    Opcode 3: Initialize Acknowledgement
  </summary>

  ```json
  {
    "t": "INIT_ACK",
    "op": 3,
    "d": {
      // User data
      // Can be array if multiple users are subscribed
    }
  }
  ```

</details>

<details>
  <summary>
    Opcode 4: Heartbeat
  </summary>

  ```json
  {
    "t": "HEARTBEAT",
    "op": 4
  }
  ```

</details>

<details>
  <summary>
    Opcode 5: Heartbeat Acknowledgement
  </summary>

  ```json
  {
    "t": "HEARTBEAT_ACK",
    "op": 5
  }
  ```

</details>

<details>
  <summary>
    Opcode 6: Presence Update
  </summary>

  ```json
  {
    "t": "PRESENCE_UPDATE",
    "op": 6,
    "d": {
      // Updated user data
      // Can be array if multiple users are subscribed
    }
  }
  ```

</details>

<details>
  <summary>
    Opcode 7: User Left
  </summary>

  ```json
  {
    "t": "USER_LEFT",
    "op": 7,
    "d": {
      "user_id": "123456789012345678"
    }
  }
  ```

</details>

<details>
  <summary>
    Opcode 8: User Joined
  </summary>

  ```json
  {
    "t": "USER_JOINED",
    "op": 8,
    "d": {
      // User data
    }
  }
  ```

</details>

<details>
  <summary>
    Opcode 9: Disconnect
  </summary>

  ```json
  {
    "t": "DISCONNECT",
    "op": 9,
    "d": {
      "error": "Connection timed out."
    }
  }
  ```

</details>

<details>
  <summary>
    Opcode 10: Storage Update
  </summary>

  ```json
  {
    "t": "STORAGE_UPDATE",
    "op": 10,
    "d": {
      // Updated user data, including the public KV map
      "storage": { "key": "value" }
    }
  }
  ```

</details>

<details>
  <summary>
    Opcode 11: Error
  </summary>

  ```json
  {
    "t": "ERROR",
    "op": 11,
    "d": "Something went wrong."
  }
  ```

</details>

<details>
  <summary>
    Opcode 12: Subscribe
  </summary>

  ```json
  {
    "op": 12,
    "d": {
      "user_id": "123456789012345678"
    }
  }
  ```

  ```json
  {
    "op": 12,
    "d": {
      "user_ids": ["123456789012345678", "234567890123456789"]
    }
  }
  ```

  ```json
  {
    "op": 12,
    "d": {
      "user_id": "ALL"
    }
  }
  ```

</details>

<details>
  <summary>
    Opcode 13: Subscribe Acknowledgement
  </summary>

  ```json
  {
    "t": "SUBSCRIBE_ACK",
    "op": 13
  }
  ```

</details>

<details>
  <summary>
    Opcode 14: Unsubscribe
  </summary>

  ```json
  {
    "op": 14,
    "d": {
      "user_id": "123456789012345678"
    }
  }
  ```

  ```json
  {
    "op": 14,
    "d": {
      "user_ids": ["123456789012345678", "234567890123456789"]
    }
  }
  ```

  If subscribed to `ALL`, close the connection to stop receiving updates.

</details>

<details>
  <summary>
    Opcode 15: Unsubscribe Acknowledgement
  </summary>

  ```json
  {
    "t": "UNSUBSCRIBE_ACK",
    "op": 15
  }
  ```

</details>

---

## KV Storage

Lantern also offers a simple key-value storage system that can be accessed through the RESTful API, WebSocket or the Lantern bot itself.

> [!NOTE]
> Admins can use `/banned user:<target>` to block a user from customizing profile fields.
> After a user is banned, profile customization is blocked from both `/custom` and `/storage` for these keys: `avatar`, `banner`, `displayname`.
> Existing values for those keys are also removed (reset to default behavior).

#### Use cases

- Configuration values for your website
- Dynamic data for your website/profile (e.g. current location)
- User-specific data (e.g. user preferences)
- Temporary data storage

#### Limits

1. Keys and values can only be strings (You can store JSON objects as strings)
2. Values can be 30,000 characters maximum
3. Keys must be alphanumeric (a-Z, A-Z, 0-9) and 255 characters max length
4. You can only store up to 512 key-value pairs linked

#### WebSocket

You can access the KV storage through the WebSocket connection. The following opcodes are available for the KV storage:

##### Opcode 10: Storage Update

This opcode is sent when a key-value pair is created, updated or deleted.

##### Payload

```json
{
  "t": "STORAGE_UPDATE",
  "op": 10,
  "d": {
    // Updated user data, including the public KV map
    "storage": { "key": "value" }
  }
}
```

#### RESTful API

Anyone can read a monitored user's KV storage. To create, update or delete values,
send the raw token from the bot's `/storage create token` command in the
`Authorization` header (no `Bearer` prefix).

##### GET `/api/v1/users/:user_id/storage`

Retrieve all key-value pairs for a specific user.

##### Parameters

| Name | Type | Description |
| ---- | ---- | ----------- |
| `user_id` | string | The ID of the user to retrieve the key-value pairs from. |

##### Response

<details>
<summary>
  Example Response
</summary>
  
  ```json
  {
    "key1": "value1",
    "key2": "value2"
  }
  ```

</details>

##### DELETE `/api/v1/users/:user_id/storage` (Requires `Authorization` header)

Delete all key-value pairs for a specific user.

##### Parameters

| Name | Type | Description |
| ---- | ---- | ----------- |
| `user_id` | string | The ID of the user to delete the key-value pairs from. |

##### Response

<details>
<summary>
  Example Response
</summary>

  ```json
  {
    "success": true
  }
  ```

</details>

##### GET `/api/v1/users/:user_id/storage/:key`

Retrieve the value of a key for a specific user.

##### Parameters

| Name | Type | Description |
| ---- | ---- | ----------- |
| `user_id` | string | The ID of the user to retrieve the key from. |
| `key` | string | The key to retrieve the value for. |

##### Response

<details>
<summary>
  Example Response
</summary>

  ```json
  {
    "value": "example_value"
  }
  ```

</details>

##### PUT `/api/v1/users/:user_id/storage/:key` (Requires `Authorization` header)

Create a new key-value pair for a specific user.

##### Parameters

| Name | Type | Description |
| ---- | ---- | ----------- |
| `user_id` | string | The ID of the user to create the key-value pair for. |
| `key` | string | The key to create. |
| `value` | string | The value to assign to the key. |

##### Response

<details>
<summary>
  Example Response
</summary>

  ```json
  {
    "success": true
  }
  ```

</details>

##### PATCH `/api/v1/users/:user_id/storage/:key` (Requires `Authorization` header)

Update the value of a key for a specific user.

##### Parameters

| Name | Type | Description |
| ---- | ---- | ----------- |
| `user_id` | string | The ID of the user to update the key-value pair for. |
| `key` | string | The key to update. |
| `value` | string | The new value to assign to the key. |

##### Response

<details>
<summary>
  Example Response
</summary>

  ```json
  {
    "success": true
  }
  ```

</details>

##### DELETE `/api/v1/users/:user_id/storage/:key` (Requires `Authorization` header)

Delete a key-value pair for a specific user.

##### Parameters

| Name | Type | Description |
| ---- | ---- | ----------- |
| `user_id` | string | The ID of the user to delete the key-value pair from. |
| `key` | string | The key to delete. |

##### Response

<details>
<summary>
  Example Response
</summary>

  ```json
  {
    "success": true
  }
  ```

</details>

---

## Self-Hosting

To self-host Lantern, you will need to have the following prerequisites installed on your system:

- [Bun](https://bun.com) for local development or [Docker Compose](https://docs.docker.com/compose/) for containers
- [Git](https://git-scm.com/downloads)
- [MongoDB](https://www.mongodb.com/try/download/community) if using the default database driver. SQLite is included with Bun.

Once you have the prerequisites installed, follow these steps to self-host Lantern:

1. Clone the repository to your local machine:

```bash
git clone https://github.com/StrinovaVN/lantern.git
```

1. Navigate to the cloned repository:

```bash
cd lantern
```

1. For local development, install the dependencies (skip this step for Docker):

```bash
bun install
```

1. Copy [`.env.example`](.env.example) to `.env` and fill in the configuration values:

```env
DISCORD_BOT_TOKEN=your_discord_bot_token
DATABASE_DRIVER=mongodb
MONGODB_URI=your_mongodb_uri
MONGODB_NAME=your_mongodb_name
ACCESS_KEY=your_private_access_key
RATE_LIMIT_KEY=your_separate_rate_limit_key
RATE_LIMITER=1
RATE_LIMIT_TRUSTED_PROXIES=
KV_TOKEN_ENCRYPTION_SECRET=your_256_bit_encryption_secret
```

To use SQLite, set `DATABASE_DRIVER=sqlite` and omit `MONGODB_URI` and `MONGODB_NAME`.
Lantern creates `database/lantern.sqlite` on startup. Docker Compose mounts the same
`./database` directory from the host. Leaving `DATABASE_DRIVER` unset keeps MongoDB.
Switching drivers selects a separate database; it does not migrate existing data.

> [!NOTE]
>
> - `KV_TOKEN_ENCRYPTION_SECRET` should be a 256-bit encryption secret that you generate. You can use a tool like [this](https://asecuritysite.com/encryption/plain). This secret is used to encrypt the KV storage token. So make sure to keep it secure.

When upgrading, replace `API_KEY` with two different secrets and update clients
to use the [new headers](#rate-limits-and-authentication) instead of `X-API-Key`.
Leaving `ACCESS_KEY` blank disables access to protected endpoints. Leaving
`RATE_LIMIT_KEY` blank disables the rate limit bypass.

`RATE_LIMITER` accepts a positive integer in requests per second. After changing
`.env`, restart the server (with Docker Compose, recreate the `api` container).
By default the limiter uses the direct peer IP. Behind a reverse proxy, set
`RATE_LIMIT_TRUSTED_PROXIES` to a comma-separated list of **direct proxy IPs as
seen by Lantern**. Only for these peers does the limiter use the last address in
`X-Forwarded-For`. The proxy must append the client IP or overwrite the header,
as in the [Caddyfile](Caddyfile).

1. Fill these configuration values in `src/config.toml` with your own values:

```toml
base_guild_id = 'your_base_guild_id'

[server]
port = 3003
```

### Docker Compose

Keep `server.port = 3003` in `src/config.toml`. Set `LANTERN_PORT` in `.env`
to change the host port (default `127.0.0.1:3003`). Compose passes `.env` to
the API at runtime, including `ACCESS_KEY`, `RATE_LIMIT_KEY` and `RATE_LIMITER`.

```bash
docker compose up -d --build
docker compose logs -f api
```

Once the bot connects to Discord, open `http://localhost:3003/docs`. Run
`docker compose up -d api` after changing `.env` to apply the new settings.

To use the optional Cloudflare-only reverse proxy, set `DOMAIN` to your
proxied hostname and run `docker compose --profile caddy up -d --build`.
Caddy forwards requests to `api:3003` over the Compose network. For per-client
limits, add Caddy's container IP to `RATE_LIMIT_TRUSTED_PROXIES`.

### Local development

Start the development server:

```bash
bun dev
```

With the example port above, open `http://localhost:3003/docs` for REST or `http://localhost:3003/graphql` for GraphQL Playground. The WebSocket URL is `ws://localhost:3003/socket`.

To register or unregister bot commands, run the corresponding command:

```bash
bun run register:commands
```
  
```bash
bun run unregister:commands
```

> [!NOTE]  
> ****Make sure you enable**** these settings in your bot's application settings:
>
> - `PRESENCE INTENT`
> - `GUILD MEMBERS INTENT`

## Contributing

We welcome contributions from the community! If you'd like to contribute to the project, please follow these guidelines:

1. Fork the repository and clone it locally.
2. Create a new branch for your feature or bug fix.
3. Make your changes and ensure the code passes any existing tests.
4. Commit your changes with descriptive commit messages that follow the [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/) standard.
5. Push your changes to your fork and submit a pull request to the `main` branch of the original repository.

Please make sure to follow the [Code of Conduct](.github/CODE_OF_CONDUCT.md) and [Contributing Guidelines](.github/CONTRIBUTING.md) when contributing to this project.

## Help

> [!NOTE]
> This version has been customized to better suit other projects in the future.
> Original version by: [DiscordPlace](https://github.com/discordplace/lantern)

## License

This project is licensed under [The GNU General Public License v3.0](LICENSE).
