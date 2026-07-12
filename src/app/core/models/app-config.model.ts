export interface WhatsAppConfig {
  mostrar: boolean;
  titulo: string;
  mensaje: string;
  numero_whatsapp: string;
  duracion: number;
}

export interface MapsConfig {
  apiKey: string;
}

export interface LinksConfig {
  cancelacion: string;
}

export interface AppConfig {
  Api_base: string;
  Url_Imagen: string;
  EmailApi_base: string;
  Api_extra?: string;
  Mensaje_WhatsApp: WhatsAppConfig;
  Maps?: MapsConfig;
  Links?: LinksConfig;
}
