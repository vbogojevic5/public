# Dijagram arhitekture sistema

```mermaid
graph TB
    subgraph "Korisnički interfejs"
        Frontend[Angular Frontend<br/>Port: 4200]
    end

    subgraph "Backend sloj"
        Backend[Node.js/Express Backend<br/>Port: 5000<br/>REST API]
        AuthMiddleware[Auth Middleware<br/>JWT Token Verification]
        SlackMiddleware[Slack Verification<br/>Middleware]
    end

    subgraph "Baza podataka"
        MongoDB[(MongoDB<br/>MongoDB Atlas<br/>Mongoose ODM)]
    end

    subgraph "Spoljni sistemi"
        Slack[Slack Platform<br/>OAuth 2.0<br/>Chat API<br/>Webhooks]
        Supabase[Supabase<br/>Storage API<br/>Image Storage]
    end

    Frontend -->|HTTP/HTTPS<br/>REST API<br/>JWT Cookies| Backend
    Backend --> AuthMiddleware
    Backend --> SlackMiddleware
    
    Backend -->|Mongoose<br/>Database Queries<br/>CRUD Operations| MongoDB
    
    Backend -->|OAuth 2.0 Flow<br/>Access Token<br/>Chat API Calls<br/>Webhook Receiving| Slack
    
    Backend -->|Supabase Storage API<br/>Image Upload/Delete<br/>Public URL Generation| Supabase

    style Frontend fill:#42b983,stroke:#35495e,stroke-width:2px,color:#fff
    style Backend fill:#61dafb,stroke:#20232a,stroke-width:2px,color:#000
    style MongoDB fill:#4db33d,stroke:#2d5016,stroke-width:2px,color:#fff
    style Slack fill:#4a154b,stroke:#2d0a30,stroke-width:2px,color:#fff
    style Supabase fill:#3ecf8e,stroke:#1e6e4e,stroke-width:2px,color:#fff
    style AuthMiddleware fill:#f7df1e,stroke:#b8860b,stroke-width:2px,color:#000
    style SlackMiddleware fill:#f7df1e,stroke:#b8860b,stroke-width:2px,color:#000
```

## Opis komponenti

### Frontend (Angular)
- **Tehnologija**: Angular framework
- **Port**: 4200 (development) / 80 (production)
- **Komunikacija**: HTTP/HTTPS zahtevi ka backend API-ju
- **Autentifikacija**: JWT tokeni čuvani u HTTP-only cookies

### Backend (Node.js/Express)
- **Tehnologija**: Node.js, Express.js
- **Port**: 5000
- **REST API**: Endpointi za autentifikaciju, organizacije, projekte, zadatke, timove, notifikacije
- **Middleware**: 
  - Auth middleware za JWT verifikaciju
  - Slack verification middleware za webhook validaciju

### Baza podataka (MongoDB)
- **Tehnologija**: MongoDB (MongoDB Atlas cloud ili lokalni Docker container)
- **ODM**: Mongoose
- **Skupovi podataka**: Korisnici, organizacije, projekti, zadaci, timovi, notifikacije, sesije, activity logs, Slack poruke

### Slack integracija
- **Tip komunikacije**: 
  - OAuth 2.0 za autentifikaciju
  - Slack API za slanje poruka (chat.write)
  - Webhooks za primanje događaja
- **Funkcionalnosti**: 
  - Automatske notifikacije za kreiranje/dodelu/završavanje zadataka
  - Ručno slanje poruka kroz aplikaciju
  - Konfiguracija kanala per organizaciju

### Supabase integracija
- **Tip komunikacije**: Supabase Storage API
- **Funkcionalnosti**: 
  - Upload slika (avatari korisnika i organizacija)
  - Delete slika
  - Generisanje javnih URL-ova
- **Storage bucket**: 'assets'
- **Folders**: 'avatars', 'organization-avatars'

## Protokoli i tehnologije komunikacije

1. **Frontend ↔ Backend**: HTTP/HTTPS, REST API, JSON format, JWT autentifikacija preko cookies
2. **Backend ↔ MongoDB**: Mongoose ODM, MongoDB wire protocol
3. **Backend ↔ Slack**: HTTPS, OAuth 2.0, Slack Web API (REST), Webhooks
4. **Backend ↔ Supabase**: HTTPS, Supabase Storage REST API

---

# Dijagram komunikacije - Login i zaštićeni API pozivi

## Scenario 1: Login proces

```mermaid
sequenceDiagram
    participant Component as Angular Component<br/>(Login)
    participant AuthService as AuthService<br/>(Frontend)
    participant Interceptor as AuthInterceptor
    participant HttpClient as HttpClient
    participant Backend as Backend API<br/>(/api/auth/login)
    participant AuthController as AuthController
    participant MongoDB as MongoDB
    
    Component->>AuthService: login(credentials)
    AuthService->>HttpClient: POST /api/auth/login<br/>{email, password}
    HttpClient->>Interceptor: intercept(request)
    Interceptor->>Interceptor: Dodaj<br/>withCredentials: true<br/>(za cookie support)
    Interceptor->>Backend: HTTP Request<br/>+ Cookies support
    Backend->>AuthController: login(req, res)
    AuthController->>MongoDB: findOne({email})
    MongoDB-->>AuthController: User object
    AuthController->>AuthController: comparePassword()
    AuthController->>AuthController: generateAuthToken()
    AuthController->>MongoDB: save(user + token)
    MongoDB-->>AuthController: Saved user
    AuthController->>Backend: res.cookie('authToken', token)
    Backend-->>HttpClient: HTTP Response<br/>+ Set-Cookie header<br/>{user, token}
    HttpClient-->>AuthService: AuthResponse
    AuthService->>AuthService: localStorage.setItem<br/>('currentUser', user)
    AuthService-->>Component: Observable<AuthResponse>
    Component->>Component: Navigate to dashboard
```

## Scenario 2: Zaštićeni API poziv (npr. getProjects)

```mermaid
sequenceDiagram
    participant Component as Angular Component<br/>(Dashboard)
    participant ProjectService as ProjectService
    participant AuthService as AuthService<br/>(check auth status)
    participant Interceptor as AuthInterceptor
    participant HttpClient as HttpClient
    participant Backend as Backend API<br/>(/api/projects)
    participant AuthMiddleware as Auth Middleware
    participant MongoDB as MongoDB
    participant ProjectController as ProjectController
    
    Component->>ProjectService: getProjects()
    ProjectService->>AuthService: isAuthenticated()
    AuthService-->>ProjectService: true (user in localStorage)
    ProjectService->>HttpClient: GET /api/projects
    HttpClient->>Interceptor: intercept(request)
    Interceptor->>Interceptor: Dodaj<br/>withCredentials: true
    Interceptor->>Backend: HTTP Request<br/>+ Cookie: authToken=xxx
    Backend->>AuthMiddleware: authenticateToken(req, res, next)
    AuthMiddleware->>AuthMiddleware: req.cookies.authToken
    AuthMiddleware->>AuthMiddleware: jwt.verify(token)
    AuthMiddleware->>MongoDB: findById(user_id)
    MongoDB-->>AuthMiddleware: User object
    AuthMiddleware->>AuthMiddleware: Proveri token<br/>u user.tokens array
    AuthMiddleware->>AuthMiddleware: req.user = {user_id, type...}
    AuthMiddleware->>ProjectController: next() → Controller
    ProjectController->>MongoDB: Query projects<br/>za user_id
    MongoDB-->>ProjectController: Projects array
    ProjectController->>Backend: res.json({projects})
    Backend-->>HttpClient: HTTP 200 Response
    HttpClient-->>ProjectService: Observable<Projects>
    ProjectService-->>Component: Projects data
```

## Scenario 3: Neuspešna autentifikacija (expired token)

```mermaid
sequenceDiagram
    participant Component as Component
    participant Service as Service
    participant Interceptor as AuthInterceptor
    participant Backend as Backend API
    participant AuthMiddleware as Auth Middleware
    participant MongoDB as MongoDB
    
    Component->>Service: API Call
    Service->>Backend: HTTP Request<br/>+ Cookie: authToken
    Backend->>AuthMiddleware: authenticateToken()
    AuthMiddleware->>AuthMiddleware: jwt.verify(token)
    AuthMiddleware-->>AuthMiddleware: TokenExpiredError
    AuthMiddleware->>Backend: res.status(401).json()<br/>"Token expired"
    Backend-->>Service: HTTP 401 Response
    Service-->>Component: Error: Token expired
    Component->>Service: logout()
    Service->>Backend: POST /api/auth/logout
    Backend-->>Service: Logout success
    Service->>Service: clearStoredData()
    Service->>Component: Redirect to login
```

## Struktura komponenti

### Frontend Slika

```mermaid
graph LR
    subgraph "Angular Frontend"
        A[Angular Component] -->|koristi| B[Service<br/>AuthService/ProjectService]
        B -->|HttpClient| C[AuthInterceptor]
        C -->|HTTP Request<br/>withCredentials: true| D[Backend API]
    end
    
    style A fill:#42b983,stroke:#35495e,stroke-width:2px,color:#fff
    style B fill:#42b983,stroke:#35495e,stroke-width:2px,color:#fff
    style C fill:#f7df1e,stroke:#b8860b,stroke-width:2px,color:#000
    style D fill:#61dafb,stroke:#20232a,stroke-width:2px,color:#000
```

### Backend Auth Flow

```mermaid
graph TD
    A[HTTP Request] -->|sa Cookie| B{Auth Middleware}
    B -->|Cookies pristup| C[req.cookies.authToken]
    B -->|Header pristup<br/>(fallback)| D[req.header Authorization]
    C --> E[JWT Verify]
    D --> E
    E -->|Valid| F[User.findById]
    E -->|Invalid| G[401 Unauthorized]
    F --> H{Token u<br/>user.tokens?}
    H -->|Da| I[req.user = user data]
    H -->|Ne| G
    I --> J[next() → Controller]
    J --> K[Controller Logic]
    
    style A fill:#61dafb,stroke:#20232a,stroke-width:2px
    style B fill:#f7df1e,stroke:#b8860b,stroke-width:2px
    style E fill:#ff6b6b,stroke:#c92a2a,stroke-width:2px,color:#fff
    style G fill:#ff6b6b,stroke:#c92a2a,stroke-width:2px,color:#fff
    style I fill:#51cf66,stroke:#2b8a3e,stroke-width:2px,color:#fff
    style J fill:#51cf66,stroke:#2b8a3e,stroke-width:2px,color:#fff
    style K fill:#339af0,stroke:#1864ab,stroke-width:2px,color:#fff
```

## Ključne karakteristike komunikacije

### Auth Interceptor
- **Lokacija**: `frontend/src/app/interceptors/auth.interceptor.ts`
- **Funkcija**: Automatski dodaje `withCredentials: true` na sve HTTP zahteve
- **Efekat**: Omogućava slanje HTTP-only cookies sa svakim zahtevom
- **Registracija**: Registrovan globalno u `app.module.ts`

### Auth Service (Frontend)
- **State Management**: Koristi `BehaviorSubject` za čuvanje trenutnog korisnika
- **Storage**: 
  - User data → `localStorage`
  - JWT token → HTTP-only cookie (automatski od strane backend-a)
- **Metode**: login, register, logout, isAuthenticated, refreshUserData

### Auth Middleware (Backend)
- **Lokacija**: `backend/middlewares/auth.js`
- **Token izvori**: 
  1. `req.cookies.authToken` (primary)
  2. `Authorization: Bearer <token>` header (fallback)
- **Verifikacija**: JWT verify + provera u MongoDB
- **Token validacija**: Proverava da li token postoji u `user.tokens` array-u

### Auth Controller (Backend)
- **Login**: Generiše JWT token → postavlja HTTP-only cookie → vraća user data
- **Logout**: Briše token iz `user.tokens` → briše cookie
- **Register**: Kreira novi User → vraća user object (bez tokena)

---

# Dijagram sekvence - Tok API zahteva sa autentifikacijom

## Osnovni tok zaštićenog API zahteva

```mermaid
%%{init: {'themeVariables': {'primaryColor':'#ffffff','primaryTextColor':'#ffffff','primaryBorderColor':'#ffffff','lineColor':'#ffffff','secondaryColor':'#ffffff','tertiaryColor':'#ffffff','textColor':'#ffffff'}}}%%
sequenceDiagram
    participant FS as Frontend Service
    participant AI as Auth Interceptor
    participant BR as Backend Route
    participant AM as Auth Middleware
    participant UM as User Model<br/>(MongoDB)
    participant BC as Backend Controller
    
    FS->>AI: HTTP Request
    AI->>BR: Request + Cookies
    BR->>AM: authenticateToken()
    AM->>UM: Verifikacija tokena
    UM-->>AM: User data
    AM->>BC: next() → Controller
    BC->>BR: Server response
    BR-->>FS: Response
```

---

# Data Flow Dijagram

## Tok podataka kroz sistem

```mermaid
%%{init: {'themeVariables': {'primaryColor':'#ffffff','primaryTextColor':'#ffffff','primaryBorderColor':'#ffffff','lineColor':'#ffffff','secondaryColor':'#ffffff','tertiaryColor':'#ffffff','textColor':'#ffffff'}}}%%
flowchart LR
    MongoDB[(MongoDB)]
    Mongoose[Mongoose ODM]
    API[Backend API]
    RxJS[RxJS<br/>BehaviorSubject<br/>Observable]
    UI[UI Component]
    
    MongoDB <--> Mongoose
    Mongoose <--> API
    API <--> RxJS
    RxJS <--> UI
```

