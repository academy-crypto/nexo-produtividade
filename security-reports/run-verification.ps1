# =============================================================================
# run-verification.ps1 — AUDITOR LOOP R5 (Execução 2)
# Executa TODA a validação pendente do lote e grava a evidência.
# Uso:  powershell -ExecutionPolicy Bypass -File security-reports\run-verification.ps1
# Requisito: shell funcional (esta sessão está sem spawn de processo).
# NUNCA altera produção: não roda migration, não faz push, não usa segredos.
# =============================================================================

$ErrorActionPreference = 'Continue'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$log = Join-Path $PSScriptRoot "exec-log-$stamp.txt"
$gitExe = 'C:\Users\malj\App\PortableGit-2.55.0.4-64-bit\cmd\git.exe'

function Step($name, $scriptBlock) {
  Write-Host "`n===== $name =====" -ForegroundColor Cyan
  "===== $name =====" | Out-File $log -Append -Encoding utf8
  $out = & $scriptBlock 2>&1
  $out | Tee-Object -Variable captured | Out-Host
  $captured | Out-File $log -Append -Encoding utf8
}

Step '0. Ambiente' { "NODE $(node -v); NPM $(npm -v)" }

Step '1. Typecheck (tsc --noEmit)' {
  npm.cmd run lint; "EXIT=$LASTEXITCODE"
}

Step '2. Suíte de testes (vitest)' {
  npm.cmd test; "EXIT=$LASTEXITCODE"
  # Esperado: 16 files / 124 passing (119 R4 + 5 agent-definition-trust)
}

Step '3. Build (vite + esbuild serverless)' {
  npm.cmd run build; "EXIT=$LASTEXITCODE"
  # Esperado: dist/ + dist/server.cjs com exports app/startServer
}

Step '4. Varredura de segredos nos artefatos' {
  $hits = Select-String -Path 'dist\assets\*.js','dist\server.cjs' `
    -Pattern 'gsk_[A-Za-z0-9]{20,}','GOCSPX-[A-Za-z0-9_-]{10,}','re_[A-Za-z0-9]{20,}_','InNlcnZpY2Vfcm9sZSIiLCJpYXQi' `
    -AllMatches
  if ($hits) { $hits | ForEach-Object { $_.Filename + ':' + $_.LineNumber } } else { 'CLEAN — nenhum padrão de segredo no bundle' }
}

Step '5. Varredura de segredos no fonte frontend (src/)' {
  $hits = Get-ChildItem -Recurse src -Include *.ts,*.tsx |
    Select-String -Pattern 'gsk_[A-Za-z0-9]{20,}','GOCSPX-[A-Za-z0-9_-]{10,}','re_[A-Za-z0-9]{20,}_','service_role'
  if ($hits) { $hits | ForEach-Object { $_.Path + ':' + $_.LineNumber } } else { 'CLEAN' }
}

if (Test-Path $gitExe) {
  Step '6. Git — estado local' {
    & $gitExe status --short; "EXIT=$LASTEXITCODE"
    & $gitExe log --oneline -3
  }
  Step '7. Git — .env jamais commitado em histórico algum?' {
    $h = & $gitExe log --all --full-history -- .env
    if ($h) { $h; 'ATENCAO: .env aparece no histórico — rotação obrigatória' } else { 'CLEAN — .env nunca entrou em commit' }
    & $gitExe fetch origin; "FETCH_EXIT=$LASTEXITCODE"
    & $gitExe log --oneline origin/main -3
  }
} else {
  Write-Host "git.exe portátil não encontrado em $gitExe — pule etapas 6-7" -ForegroundColor Yellow
}

Write-Host "`nEvidência completa salva em: $log" -ForegroundColor Green
Write-Host 'Próximos passos humanos: aplicar supabase_migrations\fase_16_ai_tables_rls.sql no SQL Editor;' 
Write-Host 'colar a saída deste script em security-reports\independent-verification.md (Execução 2).'
