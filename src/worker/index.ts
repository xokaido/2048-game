/// <reference types="@cloudflare/workers-types" />

export interface Env {
    ASSETS: Fetcher;
}

export default {
    async fetch(request: Request, env: Env, _ctx: ExecutionContext): Promise<Response> {
        const url = new URL(request.url);

        // API routes for future server-side functionality
        if (url.pathname.startsWith('/api/')) {
            return handleApiRequest(request, url);
        }

        // Serve static assets
        try {
            return await env.ASSETS.fetch(request);
        } catch (e) {
            return new Response('Not found', { status: 404 });
        }
    },
};

async function handleApiRequest(request: Request, url: URL): Promise<Response> {
    const corsHeaders = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
    };

    // Handle CORS preflight
    if (request.method === 'OPTIONS') {
        return new Response(null, { headers: corsHeaders });
    }

    // API endpoint placeholders for future functionality

    // Example: GET /api/leaderboard
    if (url.pathname === '/api/leaderboard' && request.method === 'GET') {
        // Future: Fetch leaderboard from KV or D1
        return new Response(
            JSON.stringify({ message: 'Leaderboard coming soon!' }),
            {
                headers: {
                    'Content-Type': 'application/json',
                    ...corsHeaders
                }
            }
        );
    }

    // Example: POST /api/scores
    if (url.pathname === '/api/scores' && request.method === 'POST') {
        // Future: Save score to database
        return new Response(
            JSON.stringify({ message: 'Score submission coming soon!' }),
            {
                headers: {
                    'Content-Type': 'application/json',
                    ...corsHeaders
                }
            }
        );
    }

    // 404 for unknown API routes
    return new Response(
        JSON.stringify({ error: 'Not found' }),
        {
            status: 404,
            headers: {
                'Content-Type': 'application/json',
                ...corsHeaders
            }
        }
    );
}
