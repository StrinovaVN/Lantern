export const typeDefs = /* GraphQL */ `
  type Query {
    monitoredUserCount: Int!
    """Public presence for a monitored Discord user, or null if not found."""
    user(id: ID!): User
  }

  type User {
    metadata: UserMetadata!
    status: String!
    active_platforms: ActivePlatforms!
    activities: [Activity!]!
    storage: [StorageEntry!]!
    server_tag: ServerTag
    last_seen_at: Timestamp!
  }

  type UserMetadata {
    id: ID!
    username: String!
    global_name: String
    discriminator: String!
    avatar: String
    avatar_url: String
    display_avatar_url: String!
    """Discord banner image hash."""
    banner: String
    """Discord CDN URL for the banner image."""
    banner_url: String
    bot: Boolean!
    monitoring_since: Timestamp!
  }

  type Timestamp {
    unix: Float
    """ISO 8601 UTC timestamp."""
    raw: String
  }

  type ActivePlatforms {
    desktop: String!
    mobile: String!
    web: String!
    spotify: Spotify
  }

  type Spotify {
    track_id: ID
    song: String
    artists: [String!]!
    album: String
    album_cover: String
    start_time: Timestamp
    end_time: Timestamp
  }

  type Activity {
    name: String!
    type: Int!
    state: String
    details: String
    text: String
  }

  type StorageEntry {
    key: String!
    value: String!
  }

  type ServerTag {
    guild_id: ID!
    name: String!
    icon_url: String
  }
`;
