



export const API_ENDPOINTS = {
  
  AUTH: {
    LOGIN: '/auth/login',
    REGISTER: '/auth/register',
    REFRESH_TOKEN: '/auth/refresh-token',
    CHANGE_PASSWORD: '/auth/change-password',
    ME: '/auth/me',
  },
  
  
  BIKES: {
    LIST: '/bikes',
    NEARBY: '/bikes/nearby',
    DETAIL: (id: string) => `/bikes/${id}`,
  },
  
  
  RENTALS: {
    START: '/rentals/start',
    END: '/rentals/end',
    ACTIVE: '/rentals/active',
    HISTORY: '/rentals/history',
  },
  
  
  RESERVATIONS: {
    CREATE: '/reservations',
    ACTIVE: '/reservations/active',
    CANCEL: (id: string) => `/reservations/${id}`,
    CONVERT: (id: string) => `/reservations/${id}/convert`,
  },
  
  
  PARKING_ZONES: {
    LIST: '/parking-zones',
    NEAREST: '/parking-zones/nearest',
    VALIDATE: '/parking-zones/validate',
  },
  
  
  PROBLEMS: {
    CREATE: '/problems',
    LIST: '/problems',
    ALL: '/problems/all',
    UPDATE_STATUS: (id: string) => `/problems/${id}/status`,
  },
  
  
  MESSAGES: {
    SEND: '/messages',
    LIST: '/messages',
    UNREAD_COUNT: '/messages/unread-count',
  },
  
  
  PAYMENTS: {
    ADD_METHOD: '/payments/add-method',
    METHODS: '/payments/methods',
    PROCESS: '/payments/process',
    CREDITS: {
      DEPOSIT: '/payments/credits/deposit',
      BALANCE: '/payments/credits/balance',
    },
  },
  
  
  NOTIFICATIONS: {
    LIST: '/notifications',
    MARK_READ: (id: string) => `/notifications/${id}/read`,
    DELETE: (id: string) => `/notifications/${id}`,
  },
} as const;




export const ERROR_MESSAGES = {
  NETWORK_ERROR: 'Network error. Please check your connection.',
  UNAUTHORIZED: 'You are not authorized. Please login again.',
  FORBIDDEN: 'You do not have permission to perform this action.',
  NOT_FOUND: 'Resource not found.',
  SERVER_ERROR: 'Server error. Please try again later.',
  VALIDATION_ERROR: 'Please check your input and try again.',
  UNKNOWN_ERROR: 'An unknown error occurred.',
} as const;




export const VALIDATION_RULES = {
  PASSWORD: {
    MIN_LENGTH: 8,
    REQUIRE_UPPERCASE: true,
    REQUIRE_LOWERCASE: true,
    REQUIRE_NUMBER: true,
  },
  EMAIL: {
    MAX_LENGTH: 255,
  },
  PHONE: {
    MIN_LENGTH: 7,
    MAX_LENGTH: 15,
  },
} as const;


export const MIN_CREDITS_TO_START_RENTAL = 10;
