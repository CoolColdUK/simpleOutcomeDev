export interface Database {
  public: {
    Tables: {
      profile: {
        Row: {
          id: string;
          username: string | null;
          username_normalized: string | null;
          display_name: string | null;
          username_changed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          username?: string | null;
          username_normalized?: string | null;
          display_name?: string | null;
          username_changed_at?: string | null;
        };
        Update: {
          username?: string | null;
          username_normalized?: string | null;
          display_name?: string | null;
          username_changed_at?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      space: {
        Row: {
          id: string;
          name: string;
          description: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          description?: string | null;
        };
        Update: {
          name?: string;
          description?: string | null;
        };
        Relationships: [];
      };
      space_member: {
        Row: {
          space_id: string;
          user_id: string;
          role: string;
          created_at: string;
        };
        Insert: {
          space_id: string;
          user_id: string;
          role: string;
        };
        Update: {
          role?: string;
        };
        Relationships: [];
      };
      space_invite: {
        Row: {
          id: string;
          space_id: string;
          token_hash: string;
          token_prefix: string;
          max_uses: number;
          use_count: number;
          expires_at: string | null;
          created_by: string;
          created_at: string;
          disabled_at: string | null;
          consumed_at: string | null;
        };
        Insert: {
          space_id: string;
          token_hash: string;
          token_prefix: string;
          max_uses: number;
          expires_at?: string | null;
          created_by: string;
        };
        Update: {
          disabled_at?: string | null;
        };
        Relationships: [];
      };
      space_invite_use: {
        Row: {
          id: string;
          invite_id: string;
          space_id: string;
          user_id: string;
          used_at: string;
        };
        Insert: Record<string, never>;
        Update: Record<string, never>;
        Relationships: [];
      };
      pod: {
        Row: {
          id: string;
          space_id: string;
          feature: string;
          name: string | null;
          description: string | null;
          visibility: string;
          status: string;
          created_by: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          space_id: string;
          feature: string;
          name?: string | null;
          description?: string | null;
          visibility: string;
          status?: string;
          created_by: string;
        };
        Update: {
          name?: string | null;
          description?: string | null;
          visibility?: string;
          status?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      pod_member: {
        Row: {
          pod_id: string;
          user_id: string;
          role: string;
          created_at: string;
        };
        Insert: {
          pod_id: string;
          user_id: string;
          role: string;
        };
        Update: {
          role?: string;
        };
        Relationships: [];
      };
      api_key: {
        Row: {
          id: string;
          owner_user_id: string;
          name: string;
          key_prefix: string;
          secret_hash: string;
          secret: string | null;
          kind: string;
          permissions: Record<string, unknown>;
          status: string;
          expires_at: string | null;
          last_used_at: string | null;
          revoked_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          owner_user_id: string;
          name: string;
          key_prefix: string;
          secret_hash: string;
          secret?: string | null;
          kind?: string;
          permissions: Record<string, unknown>;
          status?: string;
          expires_at?: string | null;
          last_used_at?: string | null;
          revoked_at?: string | null;
        };
        Update: {
          status?: string;
          last_used_at?: string | null;
          revoked_at?: string | null;
        };
        Relationships: [];
      };
      todo_column: {
        Row: {
          id: string;
          pod_id: string;
          title: string;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          pod_id: string;
          title: string;
          sort_order?: number;
        };
        Update: {
          title?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
      todo_card: {
        Row: {
          id: string;
          pod_id: string;
          column_id: string | null;
          title: string;
          description: string;
          due_at: string | null;
          tags: string[];
          assignee_user_id: string | null;
          sort_order: number;
          completed_at: string | null;
          icon_path: string | null;
          created_by: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          pod_id: string;
          column_id?: string | null;
          title: string;
          description?: string;
          due_at?: string | null;
          tags?: string[];
          assignee_user_id?: string | null;
          sort_order?: number;
          completed_at?: string | null;
          icon_path?: string | null;
          created_by: string;
        };
        Update: {
          column_id?: string | null;
          title?: string;
          description?: string;
          due_at?: string | null;
          tags?: string[];
          assignee_user_id?: string | null;
          sort_order?: number;
          completed_at?: string | null;
          icon_path?: string | null;
        };
        Relationships: [];
      };
      todo_card_comment: {
        Row: {
          id: string;
          pod_id: string;
          card_id: string;
          body: string;
          created_by: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          pod_id: string;
          card_id: string;
          body: string;
          created_by: string;
        };
        Update: {
          body?: string;
        };
        Relationships: [];
      };
      fp_setting: {
        Row: {
          pod_id: string;
          currency: string;
          permission: Record<string, unknown>;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          pod_id: string;
          currency?: string;
          permission?: Record<string, unknown>;
        };
        Update: {
          currency?: string;
          permission?: Record<string, unknown>;
        };
        Relationships: [];
      };
      fp_account: {
        Row: {
          id: string;
          pod_id: string;
          name: string;
          kind: string;
          opening_fund: string;
          archived: boolean;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          pod_id: string;
          name: string;
          kind: string;
          opening_fund?: number | string;
          archived?: boolean;
          notes?: string | null;
        };
        Update: {
          name?: string;
          kind?: string;
          opening_fund?: number | string;
          archived?: boolean;
          notes?: string | null;
        };
        Relationships: [];
      };
      fp_category: {
        Row: {
          id: string;
          pod_id: string;
          name: string;
          direction: string;
          budget_amount: string | null;
          budget_period: string | null;
          favourite: boolean;
          sort_order: number;
          colour: string | null;
          is_group: boolean;
          parent_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          pod_id: string;
          name: string;
          direction: string;
          budget_amount?: number | string | null;
          budget_period?: string | null;
          favourite?: boolean;
          sort_order?: number;
          colour?: string | null;
          is_group?: boolean;
          parent_id?: string | null;
        };
        Update: {
          name?: string;
          direction?: string;
          budget_amount?: number | string | null;
          budget_period?: string | null;
          favourite?: boolean;
          sort_order?: number;
          colour?: string | null;
          is_group?: boolean;
          parent_id?: string | null;
        };
        Relationships: [];
      };
      fp_filter: {
        Row: {
          id: string;
          pod_id: string;
          category_id: string;
          rule: string;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          pod_id: string;
          category_id: string;
          rule: string;
          sort_order?: number;
        };
        Update: {
          category_id?: string;
          rule?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
      fp_parser: {
        Row: {
          id: string;
          pod_id: string;
          name: string;
          identifier: string | null;
          has_header: boolean;
          skip_rows: number;
          delimiter: string;
          column_map: unknown;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          pod_id: string;
          name: string;
          identifier?: string | null;
          has_header?: boolean;
          skip_rows?: number;
          delimiter?: string;
          column_map?: unknown;
        };
        Update: {
          name?: string;
          identifier?: string | null;
          has_header?: boolean;
          skip_rows?: number;
          delimiter?: string;
          column_map?: unknown;
        };
        Relationships: [];
      };
      fp_import: {
        Row: {
          id: string;
          pod_id: string;
          parser_id: string | null;
          account_id: string;
          created_by: string;
          created_at: string;
          undone_at: string | null;
        };
        Insert: Record<string, never>;
        Update: Record<string, never>;
        Relationships: [];
      };
      fp_import_file: {
        Row: {
          id: string;
          import_id: string;
          pod_id: string;
          file_name: string;
          content_sha256: string;
          parsed: number;
          created_count: number;
          duplicate_skipped: number;
          failed: number;
          errors: unknown;
          created_at: string;
        };
        Insert: Record<string, never>;
        Update: Record<string, never>;
        Relationships: [];
      };
      fp_transaction: {
        Row: {
          id: string;
          pod_id: string;
          account_id: string;
          posted_date: string;
          posted_time: string | null;
          amount: string;
          description: string;
          recipient: string;
          notes: string;
          external_id: string | null;
          category_id: string | null;
          confirmed: boolean;
          parser_id: string | null;
          import_id: string | null;
          archived: boolean;
          parent_id: string | null;
          split_portion_count: number | null;
          split_recurrence: string | null;
          created_by: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          pod_id: string;
          account_id: string;
          posted_date: string;
          posted_time?: string | null;
          amount: number | string;
          description?: string;
          recipient?: string;
          notes?: string;
          external_id?: string | null;
          category_id?: string | null;
          confirmed?: boolean;
          parser_id?: string | null;
          import_id?: string | null;
          archived?: boolean;
          parent_id?: string | null;
          split_portion_count?: number | null;
          split_recurrence?: string | null;
          created_by: string;
        };
        Update: {
          account_id?: string;
          posted_date?: string;
          posted_time?: string | null;
          amount?: number | string;
          description?: string;
          recipient?: string;
          notes?: string;
          external_id?: string | null;
          category_id?: string | null;
          confirmed?: boolean;
          archived?: boolean;
          parent_id?: string | null;
          split_portion_count?: number | null;
          split_recurrence?: string | null;
        };
        Relationships: [];
      };
      pod_join_request: {
        Row: {
          id: string;
          pod_id: string;
          user_id: string;
          status: string;
          created_at: string;
          resolved_at: string | null;
        };
        Insert: {
          id?: string;
          pod_id: string;
          user_id: string;
          status?: string;
        };
        Update: {
          status?: string;
          resolved_at?: string | null;
        };
        Relationships: [];
      };
      tp_setting: {
        Row: {
          pod_id: string;
          default_currency: string;
          action_kind_colors: Record<string, unknown> | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {pod_id: string; default_currency?: string; action_kind_colors?: Record<string, unknown> | null};
        Update: {default_currency?: string; action_kind_colors?: Record<string, unknown> | null};
        Relationships: [];
      };
      tp_trip: {
        Row: {
          id: string;
          pod_id: string;
          title: string;
          timezone: string;
          start_date: string;
          end_date: string;
          status: string;
          budget_amount: string | null;
          budget_currency: string | null;
          maps_url: string | null;
          notes: string | null;
          locked: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          pod_id: string;
          title: string;
          timezone?: string;
          start_date: string;
          end_date: string;
          status?: string;
          budget_amount?: number | string | null;
          budget_currency?: string | null;
          maps_url?: string | null;
          notes?: string | null;
          locked?: boolean;
        };
        Update: {
          title?: string;
          timezone?: string;
          start_date?: string;
          end_date?: string;
          status?: string;
          budget_amount?: number | string | null;
          budget_currency?: string | null;
          maps_url?: string | null;
          notes?: string | null;
          locked?: boolean;
        };
        Relationships: [];
      };
      tp_destination: {
        Row: {
          id: string;
          trip_id: string;
          name: string;
          sort_order: number;
          maps_url: string | null;
          timezone_hint: string | null;
          important_info: string | null;
          active_start_date: string | null;
          active_end_date: string | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          trip_id: string;
          name: string;
          sort_order?: number;
          maps_url?: string | null;
          timezone_hint?: string | null;
          important_info?: string | null;
          active_start_date?: string | null;
          active_end_date?: string | null;
          notes?: string | null;
        };
        Update: {
          name?: string;
          sort_order?: number;
          maps_url?: string | null;
          timezone_hint?: string | null;
          important_info?: string | null;
          active_start_date?: string | null;
          active_end_date?: string | null;
          notes?: string | null;
        };
        Relationships: [];
      };
      tp_day: {
        Row: {
          id: string;
          trip_id: string;
          day_index: number;
          calendar_date: string;
          day_title: string | null;
          day_notes: string | null;
          primary_destination_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          trip_id: string;
          day_index: number;
          calendar_date: string;
          day_title?: string | null;
          day_notes?: string | null;
          primary_destination_id?: string | null;
        };
        Update: {
          day_index?: number;
          calendar_date?: string;
          day_title?: string | null;
          day_notes?: string | null;
          primary_destination_id?: string | null;
        };
        Relationships: [];
      };
      tp_day_destination: {
        Row: {day_id: string; destination_id: string};
        Insert: {day_id: string; destination_id: string};
        Update: Record<string, never>;
        Relationships: [];
      };
      tp_action: {
        Row: {
          id: string;
          trip_id: string;
          anchor_day_id: string | null;
          kind: string;
          title: string;
          place_text: string | null;
          maps_url: string | null;
          destination_id: string | null;
          from_place: string | null;
          to_place: string | null;
          from_destination_id: string | null;
          to_destination_id: string | null;
          from_maps_url: string | null;
          to_maps_url: string | null;
          check_in_at: string | null;
          check_out_at: string | null;
          check_in_timezone: string | null;
          check_out_timezone: string | null;
          start_time: string | null;
          end_time: string | null;
          cost_amount: string | null;
          cost_currency: string | null;
          booking_ref: string | null;
          url: string | null;
          notes: string | null;
          selected_route_id: string | null;
          from_location_id: string | null;
          to_location_id: string | null;
          duration_minutes: number | null;
          done: boolean;
          locked: boolean;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          trip_id: string;
          anchor_day_id?: string | null;
          kind: string;
          title: string;
          place_text?: string | null;
          maps_url?: string | null;
          destination_id?: string | null;
          from_place?: string | null;
          to_place?: string | null;
          from_destination_id?: string | null;
          to_destination_id?: string | null;
          from_maps_url?: string | null;
          to_maps_url?: string | null;
          check_in_at?: string | null;
          check_out_at?: string | null;
          check_in_timezone?: string | null;
          check_out_timezone?: string | null;
          start_time?: string | null;
          end_time?: string | null;
          cost_amount?: string | number | null;
          cost_currency?: string | null;
          booking_ref?: string | null;
          url?: string | null;
          notes?: string | null;
          selected_route_id?: string | null;
          from_location_id?: string | null;
          to_location_id?: string | null;
          duration_minutes?: number | null;
          done?: boolean;
          sort_order?: number;
        };
        Update: Record<string, unknown>;
        Relationships: [];
      };
      tp_route: {
        Row: {
          id: string;
          action_id: string;
          name: string;
          is_selected: boolean;
          notes: string | null;
          sort_order: number;
          cost_amount: string | null;
          cost_currency: string | null;
          duration_minutes: number | null;
          transport_lib_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          action_id: string;
          name: string;
          is_selected?: boolean;
          notes?: string | null;
          sort_order?: number;
          cost_amount?: string | number | null;
          cost_currency?: string | null;
          duration_minutes?: number | null;
          transport_lib_id?: string | null;
        };
        Update: {
          name?: string;
          is_selected?: boolean;
          notes?: string | null;
          sort_order?: number;
          cost_amount?: string | number | null;
          cost_currency?: string | null;
          duration_minutes?: number | null;
          transport_lib_id?: string | null;
        };
        Relationships: [];
      };
      tp_transport: {
        Row: {
          id: string;
          route_id: string;
          mode: string;
          from_place: string | null;
          to_place: string | null;
          depart_at: string | null;
          arrive_at: string | null;
          depart_timezone: string | null;
          arrive_timezone: string | null;
          cost_amount: string | null;
          cost_currency: string | null;
          booking_ref: string | null;
          url: string | null;
          notes: string | null;
          transport_lib_id: string | null;
          from_location_id: string | null;
          to_location_id: string | null;
          duration_minutes: number | null;
          done: boolean;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          route_id: string;
          mode?: string;
          from_place?: string | null;
          to_place?: string | null;
          depart_at?: string | null;
          arrive_at?: string | null;
          depart_timezone?: string | null;
          arrive_timezone?: string | null;
          cost_amount?: string | number | null;
          cost_currency?: string | null;
          booking_ref?: string | null;
          url?: string | null;
          notes?: string | null;
          transport_lib_id?: string | null;
          from_location_id?: string | null;
          to_location_id?: string | null;
          duration_minutes?: number | null;
          done?: boolean;
          sort_order?: number;
        };
        Update: Record<string, unknown>;
        Relationships: [];
      };
      tp_location: {
        Row: {
          id: string;
          trip_id: string;
          name: string;
          address: string | null;
          maps_url: string | null;
          notes: string | null;
          open_time: string | null;
          close_time: string | null;
          website: string | null;
          email: string | null;
          phone: string | null;
          country: string | null;
          location_type: string;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          trip_id: string;
          name: string;
          address?: string | null;
          maps_url?: string | null;
          notes?: string | null;
          open_time?: string | null;
          close_time?: string | null;
          website?: string | null;
          email?: string | null;
          phone?: string | null;
          country?: string | null;
          location_type?: string;
          sort_order?: number;
        };
        Update: {
          name?: string;
          address?: string | null;
          maps_url?: string | null;
          notes?: string | null;
          open_time?: string | null;
          close_time?: string | null;
          website?: string | null;
          email?: string | null;
          phone?: string | null;
          country?: string | null;
          location_type?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
      tp_action_location: {
        Row: {
          id: string;
          action_id: string;
          location_id: string;
          sort_order: number;
          done: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          action_id: string;
          location_id: string;
          sort_order?: number;
          done?: boolean;
        };
        Update: {
          sort_order?: number;
          done?: boolean;
        };
        Relationships: [];
      };
      tp_transport_lib: {
        Row: {
          id: string;
          trip_id: string;
          label: string;
          mode: string | null;
          duration_minutes: number | null;
          cost_amount: string | null;
          cost_currency: string | null;
          from_location_id: string | null;
          to_location_id: string | null;
          notes: string | null;
          important: boolean;
          important_reason: string | null;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          trip_id: string;
          label: string;
          mode?: string | null;
          duration_minutes?: number | null;
          cost_amount?: string | number | null;
          cost_currency?: string | null;
          from_location_id?: string | null;
          to_location_id?: string | null;
          notes?: string | null;
          important?: boolean;
          important_reason?: string | null;
          sort_order?: number;
        };
        Update: Record<string, unknown>;
        Relationships: [];
      };
      tp_action_transport: {
        Row: {
          id: string;
          action_id: string;
          transport_lib_id: string;
          sort_order: number;
          duration_minutes: number | null;
          cost_amount: string | null;
          cost_currency: string | null;
          from_location_id: string | null;
          to_location_id: string | null;
          done: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          action_id: string;
          transport_lib_id: string;
          sort_order?: number;
          duration_minutes?: number | null;
          cost_amount?: string | number | null;
          cost_currency?: string | null;
          from_location_id?: string | null;
          to_location_id?: string | null;
          done?: boolean;
        };
        Update: {
          sort_order?: number;
          duration_minutes?: number | null;
          cost_amount?: string | number | null;
          cost_currency?: string | null;
          from_location_id?: string | null;
          to_location_id?: string | null;
          done?: boolean;
        };
        Relationships: [];
      };
      tp_attachment: {
        Row: {
          id: string;
          pod_id: string;
          trip_id: string;
          transport_id: string | null;
          destination_id: string | null;
          storage_path: string;
          file_name: string;
          mime_type: string;
          byte_size: number;
          uploaded_by: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          pod_id: string;
          trip_id: string;
          transport_id?: string | null;
          destination_id?: string | null;
          storage_path: string;
          file_name: string;
          mime_type: string;
          byte_size: number;
          uploaded_by: string;
        };
        Update: Record<string, never>;
        Relationships: [];
      };
      bk_book: {
        Row: {
          pod_id: string;
          subtitle: string;
          summary_md: string;
          cover_storage_path: string | null;
          offline_bundle_version: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          pod_id: string;
          subtitle?: string;
          summary_md?: string;
          cover_storage_path?: string | null;
          offline_bundle_version?: number;
        };
        Update: {
          subtitle?: string;
          summary_md?: string;
          cover_storage_path?: string | null;
          offline_bundle_version?: number;
        };
        Relationships: [];
      };
      bk_outline_entry: {
        Row: {
          id: string;
          pod_id: string;
          kind: string;
          sort_order: number;
          chapter_number: number | null;
          note_number: number | null;
          title: string;
          summary_md: string;
          content_md: string;
          status: string | null;
          chapter_image_storage_path: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          pod_id: string;
          kind: string;
          sort_order: number;
          chapter_number?: number | null;
          note_number?: number | null;
          title?: string;
          summary_md?: string;
          content_md?: string;
          status?: string | null;
          chapter_image_storage_path?: string | null;
        };
        Update: {
          kind?: string;
          sort_order?: number;
          chapter_number?: number | null;
          note_number?: number | null;
          title?: string;
          summary_md?: string;
          content_md?: string;
          status?: string | null;
          chapter_image_storage_path?: string | null;
        };
        Relationships: [];
      };
      bk_asset_type: {
        Row: {
          id: string;
          pod_id: string;
          slug: string;
          label: string;
          sort_order: number;
          is_system: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          pod_id: string;
          slug: string;
          label: string;
          sort_order?: number;
          is_system?: boolean;
        };
        Update: {
          slug?: string;
          label?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
      bk_asset: {
        Row: {
          id: string;
          pod_id: string;
          asset_type_id: string;
          name: string;
          description_md: string;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          pod_id: string;
          asset_type_id: string;
          name?: string;
          description_md?: string;
          sort_order?: number;
        };
        Update: {
          asset_type_id?: string;
          name?: string;
          description_md?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
      bk_asset_image: {
        Row: {
          id: string;
          asset_id: string;
          pod_id: string;
          storage_path: string;
          sort_order: number;
          caption: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          asset_id: string;
          pod_id: string;
          storage_path: string;
          sort_order?: number;
          caption?: string | null;
        };
        Update: {
          storage_path?: string;
          sort_order?: number;
          caption?: string | null;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      create_space: {Args: {p_name: string; p_description?: string}; Returns: string};
      update_space: {Args: {p_space_id: string; p_name: string; p_description?: string}; Returns: undefined};
      update_profile_username: {Args: {p_username: string}; Returns: undefined};
      update_profile_display_name: {Args: {p_display_name: string}; Returns: undefined};
      update_space_member_role: {
        Args: {p_space_id: string; p_user_id: string; p_role: string};
        Returns: undefined;
      };
      create_space_invite: {
        Args: {p_space_id: string; p_expires_in_days: number; p_max_uses: number};
        Returns: string;
      };
      disable_space_invite: {Args: {p_invite_id: string}; Returns: undefined};
      delete_space_invite: {Args: {p_invite_id: string}; Returns: undefined};
      join_space_with_invite: {Args: {p_token: string}; Returns: string};
      list_space_invites: {
        Args: {p_space_id: string; p_status: string; p_limit: number; p_offset: number};
        Returns: {
          id: string;
          token_prefix: string;
          expires_at: string | null;
          max_uses: number;
          use_count: number;
          created_at: string;
          disabled_at: string | null;
          consumed_at: string | null;
          invite_status: string;
          total_count: number;
        }[];
      };
      create_pod: {
        Args: {
          p_space_id: string;
          p_feature: string;
          p_name: string;
          p_visibility: string;
          p_description?: string;
        };
        Returns: string;
      };
      update_pod: {
        Args: {p_pod_id: string; p_name: string; p_visibility: string; p_description?: string};
        Returns: undefined;
      };
      set_pod_status: {Args: {p_pod_id: string; p_status: string}; Returns: undefined};
      delete_pod: {Args: {p_pod_id: string}; Returns: undefined};
      join_open_pod: {Args: {p_pod_id: string}; Returns: undefined};
      create_pod_join_request: {Args: {p_pod_id: string}; Returns: string};
      approve_pod_join_request: {Args: {p_request_id: string}; Returns: undefined};
      deny_pod_join_request: {Args: {p_request_id: string}; Returns: undefined};
      add_pod_member_by_username: {
        Args: {p_pod_id: string; p_username: string; p_role: string};
        Returns: undefined;
      };
      update_pod_member_role: {
        Args: {p_pod_id: string; p_user_id: string; p_role: string};
        Returns: undefined;
      };
      create_fp_import: {
        Args: {p_pod_id: string; p_parser_id: string | null; p_account_id: string; p_files: unknown};
        Returns: string;
      };
      undo_fp_import: {Args: {p_import_id: string}; Returns: undefined};
      delete_all_fp_transactions: {Args: {p_pod_id: string}; Returns: undefined};
      sum_fp_account_balance: {Args: {p_account_id: string}; Returns: number};
      create_api_key: {
        Args: {
          p_name: string;
          p_permissions: Record<string, unknown>;
          p_expires_at?: string | null;
          p_kind?: string;
        };
        Returns: {id: string; secret: string; prefix: string};
      };
      revoke_api_key: {Args: {p_id: string}; Returns: undefined};
      update_api_key: {
        Args: {
          p_id: string;
          p_name: string;
          p_permissions: Record<string, unknown>;
          p_kind?: string;
        };
        Returns: undefined;
      };
      create_agent_space_invite: {
        Args: {
          p_space_id: string;
          p_token: string;
          p_max_uses: number;
          p_expires_at: string;
          p_created_by: string;
        };
        Returns: string;
      };
      create_agent_space: {Args: {p_actor: string; p_name: string; p_description?: string}; Returns: string};
      create_agent_pod: {
        Args: {
          p_actor: string;
          p_space_id: string;
          p_feature: string;
          p_name: string;
          p_visibility: string;
          p_description?: string;
        };
        Returns: string;
      };
      join_agent_space_with_invite: {Args: {p_actor: string; p_token: string}; Returns: string};
      create_agent_fp_import: {
        Args: {p_actor: string; p_pod_id: string; p_parser_id: string | null; p_account_id: string; p_files: unknown};
        Returns: string;
      };
      undo_agent_fp_import: {Args: {p_pod_id: string; p_import_id: string}; Returns: undefined};
      delete_agent_all_fp_transactions: {Args: {p_pod_id: string}; Returns: undefined};
      bk_renumber_outline: {Args: {p_pod_id: string}; Returns: undefined};
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
