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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      ajustes: {
        Row: {
          actualizado_en: string
          actualizado_por: string | null
          campus_id: string
          clave: string
          descripcion: string
          publico: boolean
          valor: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          actualizado_en?: string
          actualizado_por?: string | null
          campus_id: string
          clave: string
          descripcion?: string
          publico?: boolean
          valor: NonNullable<Json>
        }
        Update: {
          actualizado_en?: string
          actualizado_por?: string | null
          campus_id?: string
          clave?: string
          descripcion?: string
          publico?: boolean
          valor?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "ajustes_campus_id_fkey"
            columns: ["campus_id"]
            isOneToOne: false
            referencedRelation: "campus"
            referencedColumns: ["id"]
          },
        ]
      }
      arboles: {
        Row: {
          campus_id: string
          id: string
          r: number
          tono: number
          version_id: string
          x: number
          y: number
        }
        ComputedFields: never
        Insert: {
          campus_id: string
          id?: string
          r: number
          tono?: number
          version_id: string
          x: number
          y: number
        }
        Update: {
          campus_id?: string
          id?: string
          r?: number
          tono?: number
          version_id?: string
          x?: number
          y?: number
        }
        Relationships: [
          {
            foreignKeyName: "arboles_version_fk"
            columns: ["campus_id", "version_id"]
            isOneToOne: false
            referencedRelation: "mapa_versiones"
            referencedColumns: ["campus_id", "id"]
          },
        ]
      }
      auditoria: {
        Row: {
          accion: string
          antes: Json | null
          campus_id: string | null
          creado_en: string
          despues: Json | null
          fila_pk: NonNullable<Json>
          id: number
          tabla: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          accion: string
          antes?: Json | null
          campus_id?: string | null
          creado_en?: string
          despues?: Json | null
          fila_pk?: NonNullable<Json>
          id?: never
          tabla: string
          usuario_id?: string | null
        }
        Update: {
          accion?: string
          antes?: Json | null
          campus_id?: string | null
          creado_en?: string
          despues?: Json | null
          fila_pk?: NonNullable<Json>
          id?: never
          tabla?: string
          usuario_id?: string | null
        }
        Relationships: []
      }
      avisos: {
        Row: {
          actualizado_en: string
          campus_id: string
          creado_en: string
          creado_por: string | null
          cuerpo: string
          edificio_codigo: string | null
          ejemplo: boolean
          espacio_codigo: string | null
          id: string
          idioma: string
          imagen_path: string | null
          inicia_en: string | null
          kioscos_destino: string[]
          prioridad: number
          publicado: boolean
          termina_en: string | null
          tipo: string
          titulo: string
          vigente_desde: string | null
          vigente_hasta: string | null
        }
        ComputedFields: never
        Insert: {
          actualizado_en?: string
          campus_id: string
          creado_en?: string
          creado_por?: string | null
          cuerpo?: string
          edificio_codigo?: string | null
          ejemplo?: boolean
          espacio_codigo?: string | null
          id?: string
          idioma?: string
          imagen_path?: string | null
          inicia_en?: string | null
          kioscos_destino?: string[]
          prioridad?: number
          publicado?: boolean
          termina_en?: string | null
          tipo?: string
          titulo: string
          vigente_desde?: string | null
          vigente_hasta?: string | null
        }
        Update: {
          actualizado_en?: string
          campus_id?: string
          creado_en?: string
          creado_por?: string | null
          cuerpo?: string
          edificio_codigo?: string | null
          ejemplo?: boolean
          espacio_codigo?: string | null
          id?: string
          idioma?: string
          imagen_path?: string | null
          inicia_en?: string | null
          kioscos_destino?: string[]
          prioridad?: number
          publicado?: boolean
          termina_en?: string | null
          tipo?: string
          titulo?: string
          vigente_desde?: string | null
          vigente_hasta?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "avisos_campus_id_fkey"
            columns: ["campus_id"]
            isOneToOne: false
            referencedRelation: "campus"
            referencedColumns: ["id"]
          },
        ]
      }
      campus: {
        Row: {
          actualizado_en: string
          creado_en: string
          emergencia_desde: string | null
          emergencia_mensaje: string
          id: string
          idioma_predeterminado: string
          idiomas: string[]
          institucion: string
          mapa_alto: number
          mapa_ancho: number
          metros_por_unidad: number
          modo_emergencia: boolean
          nombre: string
          nombre_corto: string
          slug: string
          version_publicada_id: string | null
          zona_horaria: string
        }
        ComputedFields: never
        Insert: {
          actualizado_en?: string
          creado_en?: string
          emergencia_desde?: string | null
          emergencia_mensaje?: string
          id?: string
          idioma_predeterminado?: string
          idiomas?: string[]
          institucion?: string
          mapa_alto?: number
          mapa_ancho?: number
          metros_por_unidad?: number
          modo_emergencia?: boolean
          nombre: string
          nombre_corto?: string
          slug: string
          version_publicada_id?: string | null
          zona_horaria?: string
        }
        Update: {
          actualizado_en?: string
          creado_en?: string
          emergencia_desde?: string | null
          emergencia_mensaje?: string
          id?: string
          idioma_predeterminado?: string
          idiomas?: string[]
          institucion?: string
          mapa_alto?: number
          mapa_ancho?: number
          metros_por_unidad?: number
          modo_emergencia?: boolean
          nombre?: string
          nombre_corto?: string
          slug?: string
          version_publicada_id?: string | null
          zona_horaria?: string
        }
        Relationships: [
          {
            foreignKeyName: "campus_version_publicada_fk"
            columns: ["version_publicada_id"]
            isOneToOne: false
            referencedRelation: "mapa_versiones"
            referencedColumns: ["id"]
          },
        ]
      }
      carrera_lugares: {
        Row: {
          campus_id: string
          carrera_codigo: string
          edificio_codigo: string | null
          espacio_codigo: string | null
          orden: number
          version_id: string
        }
        ComputedFields: never
        Insert: {
          campus_id: string
          carrera_codigo: string
          edificio_codigo?: string | null
          espacio_codigo?: string | null
          orden: number
          version_id: string
        }
        Update: {
          campus_id?: string
          carrera_codigo?: string
          edificio_codigo?: string | null
          espacio_codigo?: string | null
          orden?: number
          version_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "carrera_lugares_carrera_fk"
            columns: ["version_id", "carrera_codigo"]
            isOneToOne: false
            referencedRelation: "carreras"
            referencedColumns: ["version_id", "codigo"]
          },
          {
            foreignKeyName: "carrera_lugares_edificio_fk"
            columns: ["version_id", "edificio_codigo"]
            isOneToOne: false
            referencedRelation: "edificios"
            referencedColumns: ["version_id", "codigo"]
          },
          {
            foreignKeyName: "carrera_lugares_espacio_fk"
            columns: ["version_id", "espacio_codigo"]
            isOneToOne: false
            referencedRelation: "espacios"
            referencedColumns: ["version_id", "codigo"]
          },
          {
            foreignKeyName: "carrera_lugares_version_fk"
            columns: ["campus_id", "version_id"]
            isOneToOne: false
            referencedRelation: "mapa_versiones"
            referencedColumns: ["campus_id", "id"]
          },
        ]
      }
      carreras: {
        Row: {
          actualizado_en: string
          campus_id: string
          codigo: string
          color: string
          creado_en: string
          datos: string[]
          descripcion: string
          ejemplo: boolean
          escaparate: boolean
          fotos: string[]
          logros: string[]
          nombre: string
          orden: number
          perfil: string[]
          siglas: string
          version_id: string
        }
        ComputedFields: never
        Insert: {
          actualizado_en?: string
          campus_id: string
          codigo: string
          color?: string
          creado_en?: string
          datos?: string[]
          descripcion?: string
          ejemplo?: boolean
          escaparate?: boolean
          fotos?: string[]
          logros?: string[]
          nombre: string
          orden?: number
          perfil?: string[]
          siglas?: string
          version_id: string
        }
        Update: {
          actualizado_en?: string
          campus_id?: string
          codigo?: string
          color?: string
          creado_en?: string
          datos?: string[]
          descripcion?: string
          ejemplo?: boolean
          escaparate?: boolean
          fotos?: string[]
          logros?: string[]
          nombre?: string
          orden?: number
          perfil?: string[]
          siglas?: string
          version_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "carreras_version_fk"
            columns: ["campus_id", "version_id"]
            isOneToOne: false
            referencedRelation: "mapa_versiones"
            referencedColumns: ["campus_id", "id"]
          },
        ]
      }
      comandos_kiosco: {
        Row: {
          campus_id: string
          creado_en: string
          creado_por: string | null
          expira_en: string
          id: string
          kiosco_codigo: string | null
          payload: NonNullable<Json>
          tipo: string
        }
        ComputedFields: never
        Insert: {
          campus_id: string
          creado_en?: string
          creado_por?: string | null
          expira_en?: string
          id?: string
          kiosco_codigo?: string | null
          payload?: NonNullable<Json>
          tipo: string
        }
        Update: {
          campus_id?: string
          creado_en?: string
          creado_por?: string | null
          expira_en?: string
          id?: string
          kiosco_codigo?: string | null
          payload?: NonNullable<Json>
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "comandos_kiosco_campus_id_fkey"
            columns: ["campus_id"]
            isOneToOne: false
            referencedRelation: "campus"
            referencedColumns: ["id"]
          },
        ]
      }
      comentarios: {
        Row: {
          atendido_en: string | null
          atendido_por: string | null
          campus_id: string
          contexto: NonNullable<Json>
          creado_en: string
          dispositivo: string | null
          estado: string
          id: string
          kiosco_codigo: string | null
          mensaje: string
          nota_admin: string
          tipo: string
          valoracion: number | null
        }
        ComputedFields: never
        Insert: {
          atendido_en?: string | null
          atendido_por?: string | null
          campus_id: string
          contexto?: NonNullable<Json>
          creado_en?: string
          dispositivo?: string | null
          estado?: string
          id?: string
          kiosco_codigo?: string | null
          mensaje?: string
          nota_admin?: string
          tipo: string
          valoracion?: number | null
        }
        Update: {
          atendido_en?: string | null
          atendido_por?: string | null
          campus_id?: string
          contexto?: NonNullable<Json>
          creado_en?: string
          dispositivo?: string | null
          estado?: string
          id?: string
          kiosco_codigo?: string | null
          mensaje?: string
          nota_admin?: string
          tipo?: string
          valoracion?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "comentarios_campus_id_fkey"
            columns: ["campus_id"]
            isOneToOne: false
            referencedRelation: "campus"
            referencedColumns: ["id"]
          },
        ]
      }
      edificios: {
        Row: {
          actualizado_en: string
          alto: number
          campus_id: string
          codigo: string
          color: string
          creado_en: string
          descripcion: string
          ejemplo: boolean
          es_zona: boolean | null
          fotos: string[]
          horario: string
          nombre: string
          orden: number
          pisos: number
          poligono: NonNullable<Json>
          puerta_x: number
          puerta_y: number
          subtitulo: string
          tipo: string
          version_id: string
        }
        ComputedFields: never
        Insert: {
          actualizado_en?: string
          alto?: number
          campus_id: string
          codigo: string
          color?: string
          creado_en?: string
          descripcion?: string
          ejemplo?: boolean
          es_zona?: never
          fotos?: string[]
          horario?: string
          nombre: string
          orden?: number
          pisos?: number
          poligono: NonNullable<Json>
          puerta_x: number
          puerta_y: number
          subtitulo?: string
          tipo?: string
          version_id: string
        }
        Update: {
          actualizado_en?: string
          alto?: number
          campus_id?: string
          codigo?: string
          color?: string
          creado_en?: string
          descripcion?: string
          ejemplo?: boolean
          es_zona?: never
          fotos?: string[]
          horario?: string
          nombre?: string
          orden?: number
          pisos?: number
          poligono?: NonNullable<Json>
          puerta_x?: number
          puerta_y?: number
          subtitulo?: string
          tipo?: string
          version_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "edificios_version_fk"
            columns: ["campus_id", "version_id"]
            isOneToOne: false
            referencedRelation: "mapa_versiones"
            referencedColumns: ["campus_id", "id"]
          },
        ]
      }
      espacios: {
        Row: {
          actualizado_en: string
          ancho: number
          campus_id: string
          codigo: string
          creado_en: string
          descripcion: string
          edificio_codigo: string
          ejemplo: boolean
          etiqueta: string
          fotos: string[]
          horario: string[]
          nombre: string
          orden: number
          piso: number
          poligono: Json | null
          tipo: string
          version_id: string
        }
        ComputedFields: never
        Insert: {
          actualizado_en?: string
          ancho?: number
          campus_id: string
          codigo: string
          creado_en?: string
          descripcion?: string
          edificio_codigo: string
          ejemplo?: boolean
          etiqueta?: string
          fotos?: string[]
          horario?: string[]
          nombre: string
          orden?: number
          piso?: number
          poligono?: Json | null
          tipo?: string
          version_id: string
        }
        Update: {
          actualizado_en?: string
          ancho?: number
          campus_id?: string
          codigo?: string
          creado_en?: string
          descripcion?: string
          edificio_codigo?: string
          ejemplo?: boolean
          etiqueta?: string
          fotos?: string[]
          horario?: string[]
          nombre?: string
          orden?: number
          piso?: number
          poligono?: Json | null
          tipo?: string
          version_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "espacios_edificio_fk"
            columns: ["version_id", "edificio_codigo"]
            isOneToOne: false
            referencedRelation: "edificios"
            referencedColumns: ["version_id", "codigo"]
          },
          {
            foreignKeyName: "espacios_version_fk"
            columns: ["campus_id", "version_id"]
            isOneToOne: false
            referencedRelation: "mapa_versiones"
            referencedColumns: ["campus_id", "id"]
          },
        ]
      }
      eventos_analitica: {
        Row: {
          campus_id: string
          creado_en: string
          destino_codigo: string | null
          destino_tipo: string | null
          dispositivo: string
          duracion_ms: number | null
          id: number
          idioma: string | null
          kiosco_codigo: string | null
          meta: NonNullable<Json>
          modo: string | null
          punto_codigo: string | null
          resultados: number | null
          sesion_efimera: string | null
          termino: string | null
          tipo: string
          version_mapa: number | null
        }
        ComputedFields: never
        Insert: {
          campus_id: string
          creado_en?: string
          destino_codigo?: string | null
          destino_tipo?: string | null
          dispositivo?: string
          duracion_ms?: number | null
          id?: never
          idioma?: string | null
          kiosco_codigo?: string | null
          meta?: NonNullable<Json>
          modo?: string | null
          punto_codigo?: string | null
          resultados?: number | null
          sesion_efimera?: string | null
          termino?: string | null
          tipo: string
          version_mapa?: number | null
        }
        Update: {
          campus_id?: string
          creado_en?: string
          destino_codigo?: string | null
          destino_tipo?: string | null
          dispositivo?: string
          duracion_ms?: number | null
          id?: never
          idioma?: string | null
          kiosco_codigo?: string | null
          meta?: NonNullable<Json>
          modo?: string | null
          punto_codigo?: string | null
          resultados?: number | null
          sesion_efimera?: string | null
          termino?: string | null
          tipo?: string
          version_mapa?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "eventos_analitica_campus_id_fkey"
            columns: ["campus_id"]
            isOneToOne: false
            referencedRelation: "campus"
            referencedColumns: ["id"]
          },
        ]
      }
      extraescolares: {
        Row: {
          actualizado_en: string
          campus_id: string
          codigo: string
          creado_en: string
          descripcion: string
          edificio_codigo: string | null
          ejemplo: boolean
          espacio_codigo: string | null
          fotos: string[]
          horario: string
          instructor: string
          nombre: string
          orden: number
          version_id: string
        }
        ComputedFields: never
        Insert: {
          actualizado_en?: string
          campus_id: string
          codigo: string
          creado_en?: string
          descripcion?: string
          edificio_codigo?: string | null
          ejemplo?: boolean
          espacio_codigo?: string | null
          fotos?: string[]
          horario?: string
          instructor?: string
          nombre: string
          orden?: number
          version_id: string
        }
        Update: {
          actualizado_en?: string
          campus_id?: string
          codigo?: string
          creado_en?: string
          descripcion?: string
          edificio_codigo?: string | null
          ejemplo?: boolean
          espacio_codigo?: string | null
          fotos?: string[]
          horario?: string
          instructor?: string
          nombre?: string
          orden?: number
          version_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "extraescolares_edificio_fk"
            columns: ["version_id", "edificio_codigo"]
            isOneToOne: false
            referencedRelation: "edificios"
            referencedColumns: ["version_id", "codigo"]
          },
          {
            foreignKeyName: "extraescolares_espacio_fk"
            columns: ["version_id", "espacio_codigo"]
            isOneToOne: false
            referencedRelation: "espacios"
            referencedColumns: ["version_id", "codigo"]
          },
          {
            foreignKeyName: "extraescolares_version_fk"
            columns: ["campus_id", "version_id"]
            isOneToOne: false
            referencedRelation: "mapa_versiones"
            referencedColumns: ["campus_id", "id"]
          },
        ]
      }
      grafo_aristas: {
        Row: {
          a: string
          accesible: boolean
          b: string
          campus_id: string
          costo: number
          id: string
          techada: boolean
          version_id: string
        }
        ComputedFields: never
        Insert: {
          a: string
          accesible?: boolean
          b: string
          campus_id: string
          costo: number
          id?: string
          techada?: boolean
          version_id: string
        }
        Update: {
          a?: string
          accesible?: boolean
          b?: string
          campus_id?: string
          costo?: number
          id?: string
          techada?: boolean
          version_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "grafo_aristas_a_fk"
            columns: ["version_id", "a"]
            isOneToOne: false
            referencedRelation: "grafo_nodos"
            referencedColumns: ["version_id", "id"]
          },
          {
            foreignKeyName: "grafo_aristas_b_fk"
            columns: ["version_id", "b"]
            isOneToOne: false
            referencedRelation: "grafo_nodos"
            referencedColumns: ["version_id", "id"]
          },
          {
            foreignKeyName: "grafo_aristas_version_fk"
            columns: ["campus_id", "version_id"]
            isOneToOne: false
            referencedRelation: "mapa_versiones"
            referencedColumns: ["campus_id", "id"]
          },
        ]
      }
      grafo_nodos: {
        Row: {
          campus_id: string
          edificio_codigo: string | null
          ejemplo: boolean
          etiqueta: string
          id: string
          piso: number
          tipo: Database["public"]["Enums"]["tipo_nodo"]
          version_id: string
          x: number
          y: number
        }
        ComputedFields: never
        Insert: {
          campus_id: string
          edificio_codigo?: string | null
          ejemplo?: boolean
          etiqueta?: string
          id?: string
          piso?: number
          tipo?: Database["public"]["Enums"]["tipo_nodo"]
          version_id: string
          x: number
          y: number
        }
        Update: {
          campus_id?: string
          edificio_codigo?: string | null
          ejemplo?: boolean
          etiqueta?: string
          id?: string
          piso?: number
          tipo?: Database["public"]["Enums"]["tipo_nodo"]
          version_id?: string
          x?: number
          y?: number
        }
        Relationships: [
          {
            foreignKeyName: "grafo_nodos_edificio_fk"
            columns: ["version_id", "edificio_codigo"]
            isOneToOne: false
            referencedRelation: "edificios"
            referencedColumns: ["version_id", "codigo"]
          },
          {
            foreignKeyName: "grafo_nodos_version_fk"
            columns: ["campus_id", "version_id"]
            isOneToOne: false
            referencedRelation: "mapa_versiones"
            referencedColumns: ["campus_id", "id"]
          },
        ]
      }
      kioscos_credenciales: {
        Row: {
          campus_id: string
          codigo: string
          creado_en: string
          rotado_en: string | null
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          campus_id: string
          codigo: string
          creado_en?: string
          rotado_en?: string | null
          token_hash: string
        }
        Update: {
          campus_id?: string
          codigo?: string
          creado_en?: string
          rotado_en?: string | null
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "kioscos_credenciales_campus_id_codigo_fkey"
            columns: ["campus_id", "codigo"]
            isOneToOne: true
            referencedRelation: "kioscos_estado"
            referencedColumns: ["campus_id", "codigo"]
          },
        ]
      }
      kioscos_estado: {
        Row: {
          activo: boolean
          actualizado_en: string
          campus_id: string
          codigo: string
          conexion: string | null
          creado_en: string
          errores_recientes: number
          fps_promedio: number | null
          info: NonNullable<Json>
          modo: string | null
          nombre: string
          punto_codigo: string | null
          ultimo_latido: string | null
          uptime_segundos: number | null
          version_app: string | null
          version_mapa: number | null
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          actualizado_en?: string
          campus_id: string
          codigo: string
          conexion?: string | null
          creado_en?: string
          errores_recientes?: number
          fps_promedio?: number | null
          info?: NonNullable<Json>
          modo?: string | null
          nombre: string
          punto_codigo?: string | null
          ultimo_latido?: string | null
          uptime_segundos?: number | null
          version_app?: string | null
          version_mapa?: number | null
        }
        Update: {
          activo?: boolean
          actualizado_en?: string
          campus_id?: string
          codigo?: string
          conexion?: string | null
          creado_en?: string
          errores_recientes?: number
          fps_promedio?: number | null
          info?: NonNullable<Json>
          modo?: string | null
          nombre?: string
          punto_codigo?: string | null
          ultimo_latido?: string | null
          uptime_segundos?: number | null
          version_app?: string | null
          version_mapa?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "kioscos_estado_campus_id_fkey"
            columns: ["campus_id"]
            isOneToOne: false
            referencedRelation: "campus"
            referencedColumns: ["id"]
          },
        ]
      }
      limites_tasa: {
        Row: {
          clave: string
          conteo: number
          ventana: string
        }
        ComputedFields: never
        Insert: {
          clave: string
          conteo?: number
          ventana: string
        }
        Update: {
          clave?: string
          conteo?: number
          ventana?: string
        }
        Relationships: []
      }
      mapa_versiones: {
        Row: {
          autor_id: string | null
          campus_id: string
          creada_en: string
          estado: Database["public"]["Enums"]["estado_version"]
          georreferencia: Json | null
          huella: string | null
          id: string
          notas: string
          numero: number
          origen_version_id: string | null
          publicada_en: string | null
        }
        ComputedFields: never
        Insert: {
          autor_id?: string | null
          campus_id: string
          creada_en?: string
          estado?: Database["public"]["Enums"]["estado_version"]
          georreferencia?: Json | null
          huella?: string | null
          id?: string
          notas?: string
          numero: number
          origen_version_id?: string | null
          publicada_en?: string | null
        }
        Update: {
          autor_id?: string | null
          campus_id?: string
          creada_en?: string
          estado?: Database["public"]["Enums"]["estado_version"]
          georreferencia?: Json | null
          huella?: string | null
          id?: string
          notas?: string
          numero?: number
          origen_version_id?: string | null
          publicada_en?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mapa_versiones_campus_id_fkey"
            columns: ["campus_id"]
            isOneToOne: false
            referencedRelation: "campus"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mapa_versiones_origen_version_id_fkey"
            columns: ["origen_version_id"]
            isOneToOne: false
            referencedRelation: "mapa_versiones"
            referencedColumns: ["id"]
          },
        ]
      }
      perfiles: {
        Row: {
          actualizado_en: string
          creado_en: string
          id: string
          idioma: string
          nombre: string
        }
        ComputedFields: never
        Insert: {
          actualizado_en?: string
          creado_en?: string
          id: string
          idioma?: string
          nombre?: string
        }
        Update: {
          actualizado_en?: string
          creado_en?: string
          id?: string
          idioma?: string
          nombre?: string
        }
        Relationships: []
      }
      personal: {
        Row: {
          actualizado_en: string
          area: string
          campus_id: string
          carrera_codigo: string | null
          categoria: string
          codigo: string
          creado_en: string
          descripcion: string
          edificio_codigo: string | null
          ejemplo: boolean
          espacio_codigo: string | null
          fotos: string[]
          horario: string
          nombre: string
          orden: number
          puesto: string
          titular: string
          version_id: string
        }
        ComputedFields: never
        Insert: {
          actualizado_en?: string
          area?: string
          campus_id: string
          carrera_codigo?: string | null
          categoria?: string
          codigo: string
          creado_en?: string
          descripcion?: string
          edificio_codigo?: string | null
          ejemplo?: boolean
          espacio_codigo?: string | null
          fotos?: string[]
          horario?: string
          nombre: string
          orden?: number
          puesto?: string
          titular?: string
          version_id: string
        }
        Update: {
          actualizado_en?: string
          area?: string
          campus_id?: string
          carrera_codigo?: string | null
          categoria?: string
          codigo?: string
          creado_en?: string
          descripcion?: string
          edificio_codigo?: string | null
          ejemplo?: boolean
          espacio_codigo?: string | null
          fotos?: string[]
          horario?: string
          nombre?: string
          orden?: number
          puesto?: string
          titular?: string
          version_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "personal_carrera_fk"
            columns: ["version_id", "carrera_codigo"]
            isOneToOne: false
            referencedRelation: "carreras"
            referencedColumns: ["version_id", "codigo"]
          },
          {
            foreignKeyName: "personal_edificio_fk"
            columns: ["version_id", "edificio_codigo"]
            isOneToOne: false
            referencedRelation: "edificios"
            referencedColumns: ["version_id", "codigo"]
          },
          {
            foreignKeyName: "personal_espacio_fk"
            columns: ["version_id", "espacio_codigo"]
            isOneToOne: false
            referencedRelation: "espacios"
            referencedColumns: ["version_id", "codigo"]
          },
          {
            foreignKeyName: "personal_version_fk"
            columns: ["campus_id", "version_id"]
            isOneToOne: false
            referencedRelation: "mapa_versiones"
            referencedColumns: ["campus_id", "id"]
          },
        ]
      }
      planos: {
        Row: {
          actualizado_en: string
          alto_px: number
          ancho_px: number
          calibracion: Json | null
          campus_id: string
          creado_en: string
          creado_por: string | null
          edificio_codigo: string | null
          ejemplo: boolean
          formato: string
          id: string
          imagen_path: string
          miniatura_path: string | null
          nombre: string
          opacidad: number
          orden: number
          piso: number | null
          recorte: Json | null
          rotacion_grados: number
          tamano_bytes: number
          tipo: Database["public"]["Enums"]["tipo_plano"]
          transformacion: Json | null
          version_id: string
          visible_por_defecto: boolean
        }
        ComputedFields: never
        Insert: {
          actualizado_en?: string
          alto_px: number
          ancho_px: number
          calibracion?: Json | null
          campus_id: string
          creado_en?: string
          creado_por?: string | null
          edificio_codigo?: string | null
          ejemplo?: boolean
          formato?: string
          id?: string
          imagen_path: string
          miniatura_path?: string | null
          nombre: string
          opacidad?: number
          orden?: number
          piso?: number | null
          recorte?: Json | null
          rotacion_grados?: number
          tamano_bytes?: number
          tipo: Database["public"]["Enums"]["tipo_plano"]
          transformacion?: Json | null
          version_id: string
          visible_por_defecto?: boolean
        }
        Update: {
          actualizado_en?: string
          alto_px?: number
          ancho_px?: number
          calibracion?: Json | null
          campus_id?: string
          creado_en?: string
          creado_por?: string | null
          edificio_codigo?: string | null
          ejemplo?: boolean
          formato?: string
          id?: string
          imagen_path?: string
          miniatura_path?: string | null
          nombre?: string
          opacidad?: number
          orden?: number
          piso?: number | null
          recorte?: Json | null
          rotacion_grados?: number
          tamano_bytes?: number
          tipo?: Database["public"]["Enums"]["tipo_plano"]
          transformacion?: Json | null
          version_id?: string
          visible_por_defecto?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "planos_edificio_fk"
            columns: ["version_id", "edificio_codigo"]
            isOneToOne: false
            referencedRelation: "edificios"
            referencedColumns: ["version_id", "codigo"]
          },
          {
            foreignKeyName: "planos_version_fk"
            columns: ["campus_id", "version_id"]
            isOneToOne: false
            referencedRelation: "mapa_versiones"
            referencedColumns: ["campus_id", "id"]
          },
        ]
      }
      pois: {
        Row: {
          accesible: boolean
          actualizado_en: string
          campus_id: string
          creado_en: string
          descripcion: string
          edificio_codigo: string | null
          ejemplo: boolean
          id: string
          nombre: string
          piso: number
          tipo: Database["public"]["Enums"]["tipo_poi"]
          version_id: string
          x: number
          y: number
        }
        ComputedFields: never
        Insert: {
          accesible?: boolean
          actualizado_en?: string
          campus_id: string
          creado_en?: string
          descripcion?: string
          edificio_codigo?: string | null
          ejemplo?: boolean
          id?: string
          nombre?: string
          piso?: number
          tipo: Database["public"]["Enums"]["tipo_poi"]
          version_id: string
          x: number
          y: number
        }
        Update: {
          accesible?: boolean
          actualizado_en?: string
          campus_id?: string
          creado_en?: string
          descripcion?: string
          edificio_codigo?: string | null
          ejemplo?: boolean
          id?: string
          nombre?: string
          piso?: number
          tipo?: Database["public"]["Enums"]["tipo_poi"]
          version_id?: string
          x?: number
          y?: number
        }
        Relationships: [
          {
            foreignKeyName: "pois_edificio_fk"
            columns: ["version_id", "edificio_codigo"]
            isOneToOne: false
            referencedRelation: "edificios"
            referencedColumns: ["version_id", "codigo"]
          },
          {
            foreignKeyName: "pois_version_fk"
            columns: ["campus_id", "version_id"]
            isOneToOne: false
            referencedRelation: "mapa_versiones"
            referencedColumns: ["campus_id", "id"]
          },
        ]
      }
      puntos_salida: {
        Row: {
          activo: boolean
          actualizado_en: string
          campus_id: string
          codigo: string
          creado_en: string
          descripcion: string
          ejemplo: boolean
          nodo_id: string
          nombre: string
          orden: number
          orientacion: number
          piso: number
          tipo: Database["public"]["Enums"]["tipo_punto_salida"]
          version_id: string
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          actualizado_en?: string
          campus_id: string
          codigo: string
          creado_en?: string
          descripcion?: string
          ejemplo?: boolean
          nodo_id: string
          nombre: string
          orden?: number
          orientacion?: number
          piso?: number
          tipo?: Database["public"]["Enums"]["tipo_punto_salida"]
          version_id: string
        }
        Update: {
          activo?: boolean
          actualizado_en?: string
          campus_id?: string
          codigo?: string
          creado_en?: string
          descripcion?: string
          ejemplo?: boolean
          nodo_id?: string
          nombre?: string
          orden?: number
          orientacion?: number
          piso?: number
          tipo?: Database["public"]["Enums"]["tipo_punto_salida"]
          version_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "puntos_salida_nodo_fk"
            columns: ["version_id", "nodo_id"]
            isOneToOne: false
            referencedRelation: "grafo_nodos"
            referencedColumns: ["version_id", "id"]
          },
          {
            foreignKeyName: "puntos_salida_version_fk"
            columns: ["campus_id", "version_id"]
            isOneToOne: false
            referencedRelation: "mapa_versiones"
            referencedColumns: ["campus_id", "id"]
          },
        ]
      }
      roles: {
        Row: {
          campus_id: string | null
          creado_en: string
          id: string
          invitado_por: string | null
          rol: Database["public"]["Enums"]["rol_app"]
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          campus_id?: string | null
          creado_en?: string
          id?: string
          invitado_por?: string | null
          rol: Database["public"]["Enums"]["rol_app"]
          usuario_id: string
        }
        Update: {
          campus_id?: string | null
          creado_en?: string
          id?: string
          invitado_por?: string | null
          rol?: Database["public"]["Enums"]["rol_app"]
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "roles_campus_id_fkey"
            columns: ["campus_id"]
            isOneToOne: false
            referencedRelation: "campus"
            referencedColumns: ["id"]
          },
        ]
      }
      rutas_compartidas: {
        Row: {
          accesos: number
          campus_id: string
          codigo: string
          creada_en: string
          desde: NonNullable<Json>
          destinos: NonNullable<Json>
          expira_en: string
          id: string
          opciones: NonNullable<Json>
          snapshot: NonNullable<Json>
          version_id: string | null
          version_numero: number
        }
        ComputedFields: never
        Insert: {
          accesos?: number
          campus_id: string
          codigo?: string
          creada_en?: string
          desde: NonNullable<Json>
          destinos: NonNullable<Json>
          expira_en?: string
          id?: string
          opciones?: NonNullable<Json>
          snapshot: NonNullable<Json>
          version_id?: string | null
          version_numero: number
        }
        Update: {
          accesos?: number
          campus_id?: string
          codigo?: string
          creada_en?: string
          desde?: NonNullable<Json>
          destinos?: NonNullable<Json>
          expira_en?: string
          id?: string
          opciones?: NonNullable<Json>
          snapshot?: NonNullable<Json>
          version_id?: string | null
          version_numero?: number
        }
        Relationships: [
          {
            foreignKeyName: "rutas_compartidas_campus_id_fkey"
            columns: ["campus_id"]
            isOneToOne: false
            referencedRelation: "campus"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rutas_compartidas_version_id_fkey"
            columns: ["version_id"]
            isOneToOne: false
            referencedRelation: "mapa_versiones"
            referencedColumns: ["id"]
          },
        ]
      }
      sinonimos: {
        Row: {
          alternativa: string
          campus_id: string
          creado_en: string
          ejemplo: boolean
          termino: string
          version_id: string
        }
        ComputedFields: never
        Insert: {
          alternativa: string
          campus_id: string
          creado_en?: string
          ejemplo?: boolean
          termino: string
          version_id: string
        }
        Update: {
          alternativa?: string
          campus_id?: string
          creado_en?: string
          ejemplo?: boolean
          termino?: string
          version_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sinonimos_version_fk"
            columns: ["campus_id", "version_id"]
            isOneToOne: false
            referencedRelation: "mapa_versiones"
            referencedColumns: ["campus_id", "id"]
          },
        ]
      }
      textos: {
        Row: {
          actualizado_en: string
          campus_id: string
          clave: string
          ejemplo: boolean
          idioma: string
          valor: NonNullable<Json>
          version_id: string
        }
        ComputedFields: never
        Insert: {
          actualizado_en?: string
          campus_id: string
          clave: string
          ejemplo?: boolean
          idioma?: string
          valor: NonNullable<Json>
          version_id: string
        }
        Update: {
          actualizado_en?: string
          campus_id?: string
          clave?: string
          ejemplo?: boolean
          idioma?: string
          valor?: NonNullable<Json>
          version_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "textos_version_fk"
            columns: ["campus_id", "version_id"]
            isOneToOne: false
            referencedRelation: "mapa_versiones"
            referencedColumns: ["campus_id", "id"]
          },
        ]
      }
    }
    Views: {
      v_busqueda: {
        Row: {
          busca: string | null
          campus_id: string | null
          cat: Database["public"]["Enums"]["categoria_busqueda"] | null
          cat_orden: number | null
          codigo: string | null
          edificio_codigo: string | null
          espacio_codigo: string | null
          orden: number | null
          subtitulo: string | null
          titulo: string | null
          titulo_norm: string | null
          version_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      buscar_entidades: {
        Args: {
          p_campus_slug: string
          p_categorias?: Database["public"]["Enums"]["categoria_busqueda"][]
          p_max?: number
          p_q: string
          p_version?: string
        }
        Returns: {
          cat: Database["public"]["Enums"]["categoria_busqueda"]
          codigo: string
          coincidencia: string
          edificio_codigo: string
          espacio_codigo: string
          puntaje: number
          subtitulo: string
          titulo: string
        }[]
      }
      clonar_version: {
        Args: { p_destino: string; p_origen: string }
        Returns: undefined
      }
      codigo_aleatorio: { Args: { longitud?: number }; Returns: string }
      consumir_limite: {
        Args: { p_clave: string; p_max: number; p_ventana?: string }
        Returns: boolean
      }
      crear_ruta_compartida: {
        Args: {
          p_campus_slug: string
          p_clave_limite: string
          p_desde: Json
          p_destinos: Json
          p_horas?: number
          p_opciones: Json
          p_snapshot: Json
        }
        Returns: Json
      }
      es_servicio: { Args: Record<PropertyKey, never>; Returns: boolean }
      es_superadmin: { Args: { p_campus?: string }; Returns: boolean }
      f_normalizar: { Args: { texto: string }; Returns: string }
      f_unaccent: { Args: { texto: string }; Returns: string }
      mapa_borrador: { Args: { p_campus: string }; Returns: Json }
      mapa_contenido_json: { Args: { p_version: string }; Returns: Json }
      mapa_json: { Args: { p_version: string }; Returns: Json }
      mapa_publicado: { Args: { p_campus_slug: string }; Returns: Json }
      mfa_ok: { Args: { p_campus: string }; Returns: boolean }
      obtener_ruta_compartida: { Args: { p_codigo: string }; Returns: Json }
      poligono_valido: { Args: { p: Json }; Returns: boolean }
      publicar_mapa: {
        Args: { p_campus: string; p_forzar?: boolean; p_notas?: string }
        Returns: string
      }
      puede_escribir: {
        Args: {
          p_campus: string
          p_roles: Database["public"]["Enums"]["rol_app"][]
        }
        Returns: boolean
      }
      puede_leer_borrador: { Args: { p_campus: string }; Returns: boolean }
      purgar_datos_caducados: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      restaurar_version: {
        Args: {
          p_campus: string
          p_descartar_borrador?: boolean
          p_notas?: string
          p_version: string
        }
        Returns: string
      }
      tablas_versionadas: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      tiene_rol: {
        Args: {
          p_campus: string
          p_roles: Database["public"]["Enums"]["rol_app"][]
        }
        Returns: boolean
      }
      uuid_o_nulo: { Args: { texto: string }; Returns: string }
      version_es_borrador: { Args: { p_version: string }; Returns: boolean }
    }
    Enums: {
      categoria_busqueda:
        | "edificio"
        | "espacio"
        | "profesor"
        | "administrativo"
        | "carrera"
        | "extraescolar"
      estado_version: "borrador" | "publicada" | "archivada"
      rol_app:
        | "superadmin"
        | "editor_mapas"
        | "editor_contenido"
        | "solo_lectura"
      tipo_nodo:
        | "camino"
        | "acceso"
        | "puerta"
        | "escalera"
        | "elevador"
        | "rampa"
        | "entrada"
      tipo_plano:
        | "campus"
        | "edificio"
        | "planta"
        | "evacuacion"
        | "accesibilidad"
      tipo_poi:
        | "bano"
        | "agua"
        | "dea"
        | "extintor"
        | "salida_emergencia"
        | "punto_reunion"
        | "cajero"
        | "estacionamiento_accesible"
      tipo_punto_salida: "kiosco" | "letrero_qr" | "entrada" | "manual"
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
    Enums: {
      categoria_busqueda: [
        "edificio",
        "espacio",
        "profesor",
        "administrativo",
        "carrera",
        "extraescolar",
      ],
      estado_version: ["borrador", "publicada", "archivada"],
      rol_app: [
        "superadmin",
        "editor_mapas",
        "editor_contenido",
        "solo_lectura",
      ],
      tipo_nodo: [
        "camino",
        "acceso",
        "puerta",
        "escalera",
        "elevador",
        "rampa",
        "entrada",
      ],
      tipo_plano: [
        "campus",
        "edificio",
        "planta",
        "evacuacion",
        "accesibilidad",
      ],
      tipo_poi: [
        "bano",
        "agua",
        "dea",
        "extintor",
        "salida_emergencia",
        "punto_reunion",
        "cajero",
        "estacionamiento_accesible",
      ],
      tipo_punto_salida: ["kiosco", "letrero_qr", "entrada", "manual"],
    },
  },
} as const
