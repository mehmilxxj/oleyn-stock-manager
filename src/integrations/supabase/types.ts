export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      ai_memo_extractions: {
        Row: {
          business_id: string
          created_at: string
          created_by: string
          estimated_cost_usd: number | null
          extracted_data: Json | null
          id: string
          latency_ms: number | null
          model_name: string | null
          status: string
        }
        Insert: {
          business_id: string
          created_at?: string
          created_by: string
          estimated_cost_usd?: number | null
          extracted_data?: Json | null
          id?: string
          latency_ms?: number | null
          model_name?: string | null
          status?: string
        }
        Update: {
          business_id?: string
          created_at?: string
          created_by?: string
          estimated_cost_usd?: number | null
          extracted_data?: Json | null
          id?: string
          latency_ms?: number | null
          model_name?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_memo_extractions_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_memo_extractions_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      analytics_events: {
        Row: {
          business_id: string
          created_at: string
          event_name: string
          id: string
          is_demo: boolean
          properties: Json
          user_id: string
        }
        Insert: {
          business_id: string
          created_at?: string
          event_name: string
          id?: string
          is_demo?: boolean
          properties?: Json
          user_id: string
        }
        Update: {
          business_id?: string
          created_at?: string
          event_name?: string
          id?: string
          is_demo?: boolean
          properties?: Json
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "analytics_events_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "analytics_events_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      businesses: {
        Row: {
          created_at: string
          id: string
          name: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      customers: {
        Row: {
          address: string | null
          business_id: string
          created_at: string
          id: string
          name: string
          phone: string | null
        }
        Insert: {
          address?: string | null
          business_id: string
          created_at?: string
          id?: string
          name: string
          phone?: string | null
        }
        Update: {
          address?: string | null
          business_id?: string
          created_at?: string
          id?: string
          name?: string
          phone?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "customers_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          business_id: string
          created_at: string
          created_by: string
          id: string
          idempotency_key: string
          invoice_id: string
          payment_method: string
        }
        Insert: {
          amount: number
          business_id: string
          created_at?: string
          created_by: string
          id?: string
          idempotency_key: string
          invoice_id: string
          payment_method?: string
        }
        Update: {
          amount?: number
          business_id?: string
          created_at?: string
          created_by?: string
          id?: string
          idempotency_key?: string
          invoice_id?: string
          payment_method?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_business_id_invoice_id_fkey"
            columns: ["business_id", "invoice_id"]
            isOneToOne: false
            referencedRelation: "invoice_balances"
            referencedColumns: ["business_id", "invoice_id"]
          },
          {
            foreignKeyName: "payments_business_id_invoice_id_fkey"
            columns: ["business_id", "invoice_id"]
            isOneToOne: false
            referencedRelation: "sales_invoices"
            referencedColumns: ["business_id", "id"]
          },
          {
            foreignKeyName: "payments_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      product_costs: {
        Row: {
          business_id: string
          product_id: string
          purchase_cost: number
        }
        Insert: {
          business_id: string
          product_id: string
          purchase_cost: number
        }
        Update: {
          business_id?: string
          product_id?: string
          purchase_cost?: number
        }
        Relationships: [
          {
            foreignKeyName: "product_costs_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_costs_business_id_product_id_fkey"
            columns: ["business_id", "product_id"]
            isOneToOne: false
            referencedRelation: "product_stock"
            referencedColumns: ["business_id", "product_id"]
          },
          {
            foreignKeyName: "product_costs_business_id_product_id_fkey"
            columns: ["business_id", "product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["business_id", "id"]
          },
        ]
      }
      products: {
        Row: {
          business_id: string
          category: string | null
          created_at: string
          id: string
          is_active: boolean
          low_stock_threshold: number
          name: string
          selling_price: number
          sku: string
          unit: string
        }
        Insert: {
          business_id: string
          category?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          low_stock_threshold?: number
          name: string
          selling_price: number
          sku: string
          unit?: string
        }
        Update: {
          business_id?: string
          category?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          low_stock_threshold?: number
          name?: string
          selling_price?: number
          sku?: string
          unit?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          business_id: string
          created_at: string
          full_name: string
          id: string
          role: string
        }
        Insert: {
          business_id: string
          created_at?: string
          full_name: string
          id: string
          role: string
        }
        Update: {
          business_id?: string
          created_at?: string
          full_name?: string
          id?: string
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      purchase_items: {
        Row: {
          business_id: string
          id: string
          line_total: number | null
          product_id: string
          purchase_id: string
          quantity: number
          unit_cost: number
        }
        Insert: {
          business_id: string
          id?: string
          line_total?: number | null
          product_id: string
          purchase_id: string
          quantity: number
          unit_cost: number
        }
        Update: {
          business_id?: string
          id?: string
          line_total?: number | null
          product_id?: string
          purchase_id?: string
          quantity?: number
          unit_cost?: number
        }
        Relationships: [
          {
            foreignKeyName: "purchase_items_business_id_product_id_fkey"
            columns: ["business_id", "product_id"]
            isOneToOne: false
            referencedRelation: "product_stock"
            referencedColumns: ["business_id", "product_id"]
          },
          {
            foreignKeyName: "purchase_items_business_id_product_id_fkey"
            columns: ["business_id", "product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["business_id", "id"]
          },
          {
            foreignKeyName: "purchase_items_business_id_purchase_id_fkey"
            columns: ["business_id", "purchase_id"]
            isOneToOne: false
            referencedRelation: "purchases"
            referencedColumns: ["business_id", "id"]
          },
        ]
      }
      purchases: {
        Row: {
          business_id: string
          created_at: string
          created_by: string
          id: string
          idempotency_key: string
          reference_number: string | null
          source: string
          supplier_id: string | null
          total_amount: number
        }
        Insert: {
          business_id: string
          created_at?: string
          created_by: string
          id?: string
          idempotency_key?: string
          reference_number?: string | null
          source?: string
          supplier_id?: string | null
          total_amount: number
        }
        Update: {
          business_id?: string
          created_at?: string
          created_by?: string
          id?: string
          idempotency_key?: string
          reference_number?: string | null
          source?: string
          supplier_id?: string | null
          total_amount?: number
        }
        Relationships: [
          {
            foreignKeyName: "purchases_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchases_business_id_supplier_id_fkey"
            columns: ["business_id", "supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["business_id", "id"]
          },
          {
            foreignKeyName: "purchases_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      sales_invoice_items: {
        Row: {
          business_id: string
          id: string
          invoice_id: string
          line_total: number | null
          product_id: string
          quantity: number
          unit_price: number
        }
        Insert: {
          business_id: string
          id?: string
          invoice_id: string
          line_total?: number | null
          product_id: string
          quantity: number
          unit_price: number
        }
        Update: {
          business_id?: string
          id?: string
          invoice_id?: string
          line_total?: number | null
          product_id?: string
          quantity?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "sales_invoice_items_business_id_invoice_id_fkey"
            columns: ["business_id", "invoice_id"]
            isOneToOne: false
            referencedRelation: "invoice_balances"
            referencedColumns: ["business_id", "invoice_id"]
          },
          {
            foreignKeyName: "sales_invoice_items_business_id_invoice_id_fkey"
            columns: ["business_id", "invoice_id"]
            isOneToOne: false
            referencedRelation: "sales_invoices"
            referencedColumns: ["business_id", "id"]
          },
          {
            foreignKeyName: "sales_invoice_items_business_id_product_id_fkey"
            columns: ["business_id", "product_id"]
            isOneToOne: false
            referencedRelation: "product_stock"
            referencedColumns: ["business_id", "product_id"]
          },
          {
            foreignKeyName: "sales_invoice_items_business_id_product_id_fkey"
            columns: ["business_id", "product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["business_id", "id"]
          },
        ]
      }
      sales_invoices: {
        Row: {
          business_id: string
          created_at: string
          created_by: string
          customer_id: string | null
          id: string
          idempotency_key: string
          invoice_number: string
          total_amount: number
        }
        Insert: {
          business_id: string
          created_at?: string
          created_by: string
          customer_id?: string | null
          id?: string
          idempotency_key: string
          invoice_number: string
          total_amount: number
        }
        Update: {
          business_id?: string
          created_at?: string
          created_by?: string
          customer_id?: string | null
          id?: string
          idempotency_key?: string
          invoice_number?: string
          total_amount?: number
        }
        Relationships: [
          {
            foreignKeyName: "sales_invoices_business_id_customer_id_fkey"
            columns: ["business_id", "customer_id"]
            isOneToOne: false
            referencedRelation: "customer_balances"
            referencedColumns: ["business_id", "customer_id"]
          },
          {
            foreignKeyName: "sales_invoices_business_id_customer_id_fkey"
            columns: ["business_id", "customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["business_id", "id"]
          },
          {
            foreignKeyName: "sales_invoices_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_invoices_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_movements: {
        Row: {
          business_id: string
          created_at: string
          created_by: string
          id: string
          idempotency_key: string | null
          movement_type: string
          product_id: string
          quantity_delta: number
          reason: string
          reference_id: string | null
        }
        Insert: {
          business_id: string
          created_at?: string
          created_by: string
          id?: string
          idempotency_key?: string | null
          movement_type: string
          product_id: string
          quantity_delta: number
          reason: string
          reference_id?: string | null
        }
        Update: {
          business_id?: string
          created_at?: string
          created_by?: string
          id?: string
          idempotency_key?: string | null
          movement_type?: string
          product_id?: string
          quantity_delta?: number
          reason?: string
          reference_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "stock_movements_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_business_id_product_id_fkey"
            columns: ["business_id", "product_id"]
            isOneToOne: false
            referencedRelation: "product_stock"
            referencedColumns: ["business_id", "product_id"]
          },
          {
            foreignKeyName: "stock_movements_business_id_product_id_fkey"
            columns: ["business_id", "product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["business_id", "id"]
          },
          {
            foreignKeyName: "stock_movements_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      suppliers: {
        Row: {
          business_id: string
          created_at: string
          id: string
          name: string
          phone: string | null
        }
        Insert: {
          business_id: string
          created_at?: string
          id?: string
          name: string
          phone?: string | null
        }
        Update: {
          business_id?: string
          created_at?: string
          id?: string
          name?: string
          phone?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "suppliers_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      customer_balances: {
        Row: {
          address: string | null
          business_id: string | null
          customer_id: string | null
          name: string | null
          phone: string | null
          total_due: number | null
          total_paid: number | null
          total_sales: number | null
        }
        Relationships: [
          {
            foreignKeyName: "customers_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      invoice_balances: {
        Row: {
          business_id: string | null
          created_at: string | null
          customer_id: string | null
          invoice_id: string | null
          invoice_number: string | null
          outstanding_amount: number | null
          paid_amount: number | null
          payment_status: string | null
          total_amount: number | null
        }
        Relationships: [
          {
            foreignKeyName: "sales_invoices_business_id_customer_id_fkey"
            columns: ["business_id", "customer_id"]
            isOneToOne: false
            referencedRelation: "customer_balances"
            referencedColumns: ["business_id", "customer_id"]
          },
          {
            foreignKeyName: "sales_invoices_business_id_customer_id_fkey"
            columns: ["business_id", "customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["business_id", "id"]
          },
          {
            foreignKeyName: "sales_invoices_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      product_stock: {
        Row: {
          business_id: string | null
          category: string | null
          current_stock: number | null
          is_active: boolean | null
          low_stock_threshold: number | null
          name: string | null
          product_id: string | null
          selling_price: number | null
          sku: string | null
          unit: string | null
        }
        Relationships: [
          {
            foreignKeyName: "products_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      adjust_stock: {
        Args: {
          p_idempotency_key: string
          p_product_id: string
          p_quantity_delta: number
          p_reason: string
        }
        Returns: string
      }
      create_customer: {
        Args: { p_address?: string; p_name: string; p_phone?: string }
        Returns: string
      }
      create_product: {
        Args: {
          p_category: string
          p_low_stock_threshold?: number
          p_name: string
          p_opening_stock?: number
          p_purchase_cost: number
          p_selling_price: number
          p_sku: string
          p_unit: string
        }
        Returns: string
      }
      create_purchase: {
        Args: {
          p_idempotency_key: string
          p_items: Json
          p_reference_number: string
          p_source?: string
          p_supplier_id: string
        }
        Returns: string
      }
      create_sales_invoice: {
        Args: {
          p_customer_id: string
          p_idempotency_key: string
          p_initial_payment: number
          p_items: Json
          p_payment_method?: string
        }
        Returns: string
      }
      create_supplier: {
        Args: { p_name: string; p_phone?: string }
        Returns: string
      }
      current_business_id: { Args: never; Returns: string }
      current_user_role: { Args: never; Returns: string }
      record_payment: {
        Args: {
          p_amount: number
          p_idempotency_key: string
          p_invoice_id: string
          p_payment_method?: string
        }
        Returns: string
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
