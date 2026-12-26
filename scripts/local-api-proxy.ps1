$ErrorActionPreference = 'Stop'
$listenAddress = 'http://127.0.0.1:8001/'
$upstreamBase = 'https://hostel-wifi-smart-dns.onrender.com'
$listener = [System.Net.HttpListener]::new()
$listener.Prefixes.Add($listenAddress)

try {
    $listener.Start()
    Write-Output "Local API bridge listening at $listenAddress"
    while ($listener.IsListening) {
        $context = $listener.GetContext()
        $request = $context.Request
        $response = $context.Response
        try {
            $path = $request.RawUrl
            if (-not ($path.StartsWith('/api/') -or $path -eq '/docs' -or $path -eq '/openapi.json')) {
                $response.StatusCode = 404
                $bytes = [Text.Encoding]::UTF8.GetBytes('{"detail":"Unknown local API bridge route"}')
            } else {
                $target = $upstreamBase + $path
                $headers = @{ Accept = 'application/json' }
                if ($request.Headers['Authorization']) { $headers.Authorization = $request.Headers['Authorization'] }
                $invoke = @{
                    Uri = $target
                    Method = $request.HttpMethod
                    Headers = $headers
                    TimeoutSec = 60
                    UseBasicParsing = $true
                    ErrorAction = 'Stop'
                }
                if ($request.HasEntityBody) {
                    $reader = [IO.StreamReader]::new($request.InputStream, $request.ContentEncoding)
                    $invoke.Body = $reader.ReadToEnd()
                    $reader.Dispose()
                    if ($request.ContentType) { $invoke.ContentType = $request.ContentType }
                }
                try {
                    $upstream = Invoke-WebRequest @invoke
                    $response.StatusCode = [int]$upstream.StatusCode
                    if ($upstream.Headers['Content-Type']) { $response.ContentType = $upstream.Headers['Content-Type'] }
                    $bytes = [Text.Encoding]::UTF8.GetBytes([string]$upstream.Content)
                } catch {
                    $upstreamResponse = $_.Exception.Response
                    if ($upstreamResponse) {
                        $response.StatusCode = [int]$upstreamResponse.StatusCode
                        $errorReader = [IO.StreamReader]::new($upstreamResponse.GetResponseStream())
                        $errorBody = $errorReader.ReadToEnd()
                        $errorReader.Dispose()
                        $bytes = [Text.Encoding]::UTF8.GetBytes($errorBody)
                    } else {
                        $response.StatusCode = 502
                        $bytes = [Text.Encoding]::UTF8.GetBytes('{"detail":"Render API connection failed"}')
                        Write-Output "Upstream connection failed for $path. $($_.Exception.Message)"
                    }
                }
            }
            $response.ContentType = if ($response.ContentType) { $response.ContentType } else { 'application/json; charset=utf-8' }
            $response.ContentLength64 = $bytes.Length
            $response.OutputStream.Write($bytes, 0, $bytes.Length)
        } catch {
            Write-Output "Bridge request failed. $($_.Exception.Message)"
            if (-not $response.OutputStream.CanWrite) { continue }
            $response.StatusCode = 502
        } finally {
            $response.Close()
        }
    }
} finally {
    if ($listener.IsListening) { $listener.Stop() }
    $listener.Close()
}
