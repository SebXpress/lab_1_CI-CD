param([string]$BaseUri = 'http://localhost:3000')

$ErrorActionPreference = 'Stop'
$BaseUri = $BaseUri.TrimEnd('/')

function Test-Request {
    param([string]$Method, [string]$Path, [int]$ExpectedStatus, $Body = $null)
    $requestOptions = @{
        Uri = "$BaseUri$Path"
        Method = $Method
        UseBasicParsing = $true
    }
    if ($null -ne $Body) {
        $requestOptions.ContentType = 'application/json; charset=utf-8'
        $requestOptions.Body = [System.Text.Encoding]::UTF8.GetBytes(($Body | ConvertTo-Json))
    }
    $response = $null
    try {
        $response = Invoke-WebRequest @requestOptions
        $actualStatus = [int]$response.StatusCode
    } catch {
        if ($null -eq $_.Exception.Response) { throw }
        $actualStatus = [int]$_.Exception.Response.StatusCode
    }
    if ($actualStatus -ne $ExpectedStatus) {
        throw "$Method $Path esperaba HTTP $ExpectedStatus; recibio $actualStatus"
    }
    Write-Host "OK $Method $Path -> HTTP $actualStatus"
    if ($null -ne $response -and $response.Content) {
        return ($response.Content | ConvertFrom-Json)
    }
}

# Identificacion distinta por ejecucion para no tocar datos existentes.
$persona = @{
    nombres = 'Ana'
    apellidos = 'Perez'
    identificacion = 'LAB-' + [guid]::NewGuid().ToString('N').Substring(0, 12)
    correo = 'ana.prueba@example.com'
    telefono = '0991234567'
}
$id = $null
try {
    $creada = Test-Request POST /persona 201 $persona
    $id = $creada.id_persona
    if (-not $id -or $creada.estado -ne $true) { throw 'No se genero UUID o estado por defecto' }
    $lista = @(Test-Request GET /persona 200)
    if (-not ($lista | Where-Object { $_.id_persona -eq $id })) { throw 'La persona no aparece en el listado' }
    $consultada = Test-Request GET "/persona/$id" 200
    if ($consultada.identificacion -ne $persona.identificacion) { throw 'La consulta no coincide' }
    $actualizada = Test-Request PATCH "/persona/$id" 200 @{ telefono = '0989898980'; estado = $false }
    if ($actualizada.telefono -ne '0989898980' -or $actualizada.estado -ne $false) { throw 'PATCH no actualizo los datos' }
    $consultada = Test-Request GET "/persona/$id" 200
    if ($consultada.telefono -ne '0989898980' -or $consultada.estado -ne $false) { throw 'PATCH no persistio en la BD' }
    $null = Test-Request POST /persona 409 $persona
    $null = Test-Request POST /persona 400 @{ nombres = 'Carlos'; apellidos = 'Lopez'; identificacion = 'PRUEBA-002'; correo = 'correo-invalido' }
    $null = Test-Request POST /persona 400 @{ correo = 'ana@example.com' }
    $null = Test-Request PATCH "/persona/$id" 400 @{ nombres = $null }
    $null = Test-Request PATCH "/persona/$id" 400 @{ estado = 'false' }
    $null = Test-Request PATCH "/persona/$id" 400 @{ campoDesconocido = 'no permitido' }
    $null = Test-Request GET /persona/no-es-uuid 400
    $null = Test-Request DELETE "/persona/$id" 200
    $null = Test-Request GET "/persona/$id" 404
    $null = Test-Request PATCH "/persona/$id" 404 @{ telefono = '0991234567' }
    $null = Test-Request DELETE "/persona/$id" 404
    $id = $null
    Write-Host 'Resultado: 16 comprobaciones HTTP correctas. Datos temporales eliminados.'
} finally {
    if ($id) {
        # Solo elimina la persona creada por esta ejecucion si una prueba falla.
        Invoke-RestMethod -Uri "$BaseUri/persona/$id" -Method Delete -ErrorAction Continue | Out-Null
    }
}
