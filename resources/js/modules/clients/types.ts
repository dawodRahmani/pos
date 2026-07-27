export interface Client {
    id: number;
    name: string;
    contact_person: string | null;
    company: string | null;
    email: string | null;
    phone: string | null;
    address: string | null;
    notes: string | null;
    is_major_account: boolean;
    created_at: string;
    updated_at: string;
}

export interface ClientFormData {
    name: string;
    email: string;
    phone: string;
    contact_person: string;
    company: string;
    address: string;
    notes: string;
    is_major_account: boolean;
    [key: string]: string | boolean;
}
