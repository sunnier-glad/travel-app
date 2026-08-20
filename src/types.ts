export type TabId = "home" | "ai" | "publish" | "messages" | "profile";

export interface ApiUser {
  id: string;
  email: string;
  nickname: string;
  avatar: string;
  bio: string;
  birthday: string;
  hobbies: string;
}

export interface AuthSession {
  token: string;
  user: ApiUser;
}

export interface ApiErrorResponse {
  error: string;
  details?: unknown;
}

export interface Author {
  id: string;
  name: string;
  avatar: string;
  bio?: string;
}

export interface PublicUser {
  id: string;
  name: string;
  avatar: string;
  bio?: string;
}

export type FriendshipStatus = "none" | "friends" | "incoming" | "outgoing";

export interface FriendSearchResult extends PublicUser {
  friendshipStatus: FriendshipStatus;
}

export interface FriendRequestSummary {
  id: string;
  status: "pending" | "accepted" | "rejected";
  requester: PublicUser;
  addressee: PublicUser;
  createdAt: string;
}

export interface FriendsOverview {
  friends: PublicUser[];
  incomingRequests: FriendRequestSummary[];
  outgoingRequests: FriendRequestSummary[];
}

export interface Comment {
  id: string;
  postId: string;
  authorName: string;
  authorAvatar: string;
  content: string;
  createdAt: string;
}

export interface TravelPost {
  id: string;
  title: string;
  excerpt: string;
  content: string;
  location: string;
  destinationId: string;
  destination?: string;
  category: string;
  coverImage: string;
  images?: string[];
  isRecruiting?: boolean;
  tripStartDate?: string;
  tripPeopleLimit?: string;
  tripBudget?: string;
  tripPreference?: string;
  tripMateAcceptedCount?: number;
  tripMateIsFull?: boolean;
  author: Author;
  createdAt: string;
  readCount: number;
  likeCount: number;
  commentCount: number;
  liked: boolean;
  collected: boolean;
}

export interface Destination {
  id: string;
  name: string;
  subtitle: string;
  coverImage: string;
  postCount: number;
  tags: string[];
}

export interface TravelPlanReference {
  id: string;
  title: string;
  location: string;
  destination: string;
}

export interface TravelPlanDay {
  title: string;
  items: string[];
}

export type TravelPlanRouteMode = "driving" | "walking" | "transit" | "mixed";

export type TravelPlanRouteStopType = "start" | "transport" | "spot" | "food" | "stay" | "other";

export type TravelPlanRouteResolutionStatus = "pending" | "resolved" | "failed";

export interface TravelPlanRouteStop {
  id: string;
  dayIndex: number;
  order: number;
  name: string;
  type: TravelPlanRouteStopType;
  description: string;
  amapPoiId: string;
  longitude: number | null;
  latitude: number | null;
  resolvedAddress: string;
  resolutionStatus: TravelPlanRouteResolutionStatus;
}

export interface TravelPlanRouteSegment {
  id: string;
  fromStopId: string;
  toStopId: string;
  mode: TravelPlanRouteMode;
  status: "line" | "planned" | "failed";
  polyline: string[];
  distanceText: string;
  durationText: string;
}

export interface TravelPlan {
  id: string;
  title: string;
  destination: string;
  fromCity: string;
  budget: string;
  days: number;
  people: string;
  transport: string;
  stay: string;
  preferences: string[];
  summary: string;
  itinerary: TravelPlanDay[];
  references: TravelPlanReference[];
  routeMode: TravelPlanRouteMode;
  routeStops: TravelPlanRouteStop[];
  routeSegments: TravelPlanRouteSegment[];
  createdAt: string;
  updatedAt: string;
}

export interface EditableTravelPlan {
  title: string;
  destination: string;
  fromCity: string;
  budget: string;
  days: number;
  people: string;
  transport: string;
  stay: string;
  preferences: string[];
  summary: string;
  itinerary: TravelPlanDay[];
  references: TravelPlanReference[];
  routeMode: TravelPlanRouteMode;
  routeStops: TravelPlanRouteStop[];
  routeSegments: TravelPlanRouteSegment[];
}

export interface Draft {
  id?: string;
  title: string;
  location: string;
  destinationId: string;
  destination?: string;
  category: string;
  content: string;
  coverImage: string;
  imageUrls?: string[];
  isRecruiting?: boolean;
  tripStartDate?: string;
  tripPeopleLimit?: string;
  tripBudget?: string;
  tripPreference?: string;
  updatedAt: string;
}

export interface UserProfile {
  name: string;
  avatar: string;
  bio: string;
  birthday: string;
  hobbies: string;
}

export interface AppNotification {
  id: string;
  type: "like" | "comment" | "follow" | "recommendation";
  title: string;
  content: string;
  createdAt: string;
  read: boolean;
}

export interface DirectMessage {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  read: boolean;
  createdAt: string;
}

export interface ConversationSummary {
  id: string;
  otherUser: PublicUser;
  lastMessage: DirectMessage | null;
  unreadCount: number;
  updatedAt: string;
}

export interface TripMatePostSummary {
  id: string;
  title: string;
  location: string;
  destination: string;
  coverImage: string;
  images?: string[];
  isRecruiting: boolean;
  tripStartDate: string;
  tripPeopleLimit: string;
  tripBudget: string;
  tripPreference: string;
  tripMateAcceptedCount?: number;
  tripMateIsFull?: boolean;
}

export interface TripMateRequestSummary {
  id: string;
  status: "pending" | "accepted" | "rejected";
  message: string;
  createdAt: string;
  updatedAt: string;
  post: TripMatePostSummary;
  author: PublicUser;
  requester: PublicUser;
}

export interface TripMateOverview {
  received: TripMateRequestSummary[];
  sent: TripMateRequestSummary[];
  recruitingPosts: TripMatePostSummary[];
}

export interface Checkin {
  id: string;
  title: string;
  location: string;
  destination: string;
  stage: string;
  note: string;
  coverImage: string;
  visitedAt: string;
  createdAt: string;
}

export interface CheckinInput {
  title: string;
  location: string;
  destination: string;
  stage: string;
  note: string;
  coverImage: string;
  visitedAt: string;
}

export interface AppState {
  posts: TravelPost[];
  comments: Comment[];
  destinations: Destination[];
  draft: Draft;
  profile: UserProfile;
  notifications: AppNotification[];
}
