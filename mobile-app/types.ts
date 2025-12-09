export interface ItemFeatures {
    category: string;
    name?: string;
    gender: string;
    color: string;
    style: string;
    season: string;
    detailed_category?: string;
    brand?: string;
    original_filename?: string;
}

export interface Item {
    id: number;
    image_url: string;
    features: ItemFeatures;
    reason?: string;
}

export interface UserContext {
    topColor?: string;
    topStyle?: string;
}

export interface VoteRequest {
    user_id: string;
    item_id: number;
    liked: boolean;
}
