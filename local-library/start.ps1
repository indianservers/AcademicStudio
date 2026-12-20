$ErrorActionPreference="Stop"
$base=Join-Path $env:LOCALAPPDATA 'AcademicStudio\library-mysql'
$server=Join-Path $env:ProgramFiles 'MySQL\MySQL Server 8.0\bin\mysqld.exe'
$init=Join-Path $base 'initial.sql'
if (!(Test-Path $base)) {
  New-Item -ItemType Directory -Path $base | Out-Null
  $password=[guid]::NewGuid().ToString('N')+[guid]::NewGuid().ToString('N')
  $root=[guid]::NewGuid().ToString('N')+[guid]::NewGuid().ToString('N')
  @{user='studio';password=$password;database='academic_studio'} | ConvertTo-Json | Set-Content "$base\client.json" -Encoding ascii
  @"
ALTER USER 'root'@'localhost' IDENTIFIED BY '$root';
CREATE DATABASE academic_studio CHARACTER SET utf8mb4;
CREATE USER 'studio'@'127.0.0.1' IDENTIFIED BY '$password';
GRANT SELECT, INSERT, UPDATE, CREATE, REFERENCES ON academic_studio.* TO 'studio'@'127.0.0.1';
"@ | Set-Content $init -Encoding ascii
  & $server --no-defaults --initialize-insecure "--datadir=$base\data"
  if ($LASTEXITCODE) {throw 'Initialization failed'}
}
if (!(Get-NetTCPConnection -State Listen -LocalPort 33461 -ErrorAction SilentlyContinue)) {
  $options=@('--no-defaults',"--datadir=""$base\data""",'--bind-address=127.0.0.1','--port=33461','--mysqlx=OFF','--skip-name-resolve',"--log-error=""$base\mysql.log""")
  if(Test-Path $init){$options+="--init-file=""$init"""}
  $p=Start-Process -FilePath $server -ArgumentList $options -WindowStyle Hidden -PassThru
  for($i=0;$i -lt 40;$i++){
    Start-Sleep -Milliseconds 500
    if($p.HasExited){throw "See $base\mysql.log"}
    if(Get-NetTCPConnection -State Listen -LocalPort 33461 -ErrorAction SilentlyContinue){break}
  }
  if((Test-Path $init) -and (Select-String -Path "$base\mysql.log" -Pattern 'ready for connections')){Move-Item -LiteralPath $init -Destination "$base\initial.applied"}
}
Write-Output 'Academic Studio MySQL on 127.0.0.1 port 33461'
