pipeline {
  agent any
  triggers { pollSCM('H/2 * * * *') }
  environment {
    CI = 'true'
    FRONTEND_URL = 'http://localhost:5173'
    API_URL = 'http://localhost:3000'
    JMETER = "${env.HOME}/apache-jmeter-5.6.3/bin/jmeter"
    // sonar-scanner lee SONAR_HOST_URL y SONAR_TOKEN del entorno: no van en el comando ni en el log
    SONAR_HOST_URL = "${env.SONAR_HOST}"
  }
  stages {
    stage('Construccion automatica') {
      steps {
        sh 'rm -rf reports && mkdir -p reports'
        sh 'npm ci'
        sh 'cd backend && npm ci'
        sh 'npm run lint'
        sh 'npm run build'
        archiveArtifacts artifacts: 'dist/**', fingerprint: true
      }
    }
    stage('Analisis estatico (SonarQube)') {
      steps {
        catchError(buildResult: 'UNSTABLE', stageResult: 'FAILURE') {
          sh 'cd backend && npm run coverage'
          sh 'sonar-scanner'
        }
      }
    }
    stage('Pruebas unitarias (Jest + Vitest)') {
      steps {
        catchError(buildResult: 'UNSTABLE', stageResult: 'FAILURE') {
          sh 'cd backend && npm test'
          sh 'npx vitest run'
        }
      }
    }
    stage('Despliegue / entorno de pruebas (Docker)') {
      steps {
        catchError(buildResult: 'UNSTABLE', stageResult: 'FAILURE') {
          sh 'docker compose up -d --build'
          // Espera hasta 2 minutos a que la API y el frontend respondan
          sh '''
            for i in $(seq 1 60); do
              if curl -sf -o /dev/null "$API_URL/api/cursos" && curl -sf -o /dev/null "$FRONTEND_URL/"; then
                echo "Entorno listo tras $i intentos"
                exit 0
              fi
              sleep 2
            done
            docker compose ps
            docker compose logs --tail=50 backend
            exit 1
          '''
        }
      }
    }
    stage('Pruebas funcionales (Selenium)') {
      environment {
        JEST_JUNIT_OUTPUT_DIR = '../reports/e2e'
        JEST_JUNIT_OUTPUT_NAME = 'selenium.xml'
      }
      steps {
        catchError(buildResult: 'UNSTABLE', stageResult: 'FAILURE') {
          // Chrome headless contra el entorno Docker (frontend :5173, API :3000)
          sh 'cd e2e && npm ci && npm run test:ci'
        }
      }
    }
    stage('Pruebas de API (Postman/Newman)') {
      steps {
        catchError(buildResult: 'UNSTABLE', stageResult: 'FAILURE') {
          sh 'npm run test:api -- --env-var baseUrl=$API_URL'
        }
      }
    }
    stage('Pruebas de rendimiento (JMeter)') {
      steps {
        catchError(buildResult: 'UNSTABLE', stageResult: 'FAILURE') {
          sh 'rm -rf reports/jmeter && mkdir -p reports/jmeter'
          sh '''"$JMETER" -n -t perf/StudyHub-CI.jmx \\
            -Jhost=localhost -Jpuerto=3000 -Jusuarios=50 -Jrampup=10 -Jiteraciones=5 \\
            -l reports/jmeter/resultados.jtl -j reports/jmeter/jmeter.log \\
            -e -o reports/jmeter/html'''
          sh 'node perf/verificar-resultados.js reports/jmeter/html'
        }
      }
    }
    stage('Pruebas de seguridad (OWASP ZAP)') {
      steps {
        catchError(buildResult: 'UNSTABLE', stageResult: 'FAILURE') {
          sh 'rm -rf reports/zap && ./seguridad/zap-baseline.sh'
        }
      }
    }
    stage('Gestion de issues') {
      steps {
        catchError(buildResult: 'UNSTABLE', stageResult: 'FAILURE') {
          // Issues que cierran los commits del build (Fix #N) y bugs abiertos, consultados con gh
          sh 'DESDE="${GIT_PREVIOUS_SUCCESSFUL_COMMIT:-}" HASTA="${GIT_COMMIT:-HEAD}" ./scripts-ci/reporte-issues.sh'
        }
      }
    }
  }
  post {
    always {
      junit allowEmptyResults: true, testResults: 'reports/e2e/*.xml, reports/newman/*.xml'
      archiveArtifacts artifacts: 'reports/**', allowEmptyArchive: true
    }
    failure { script { crearIssueDeBuild() } }
    unstable { script { crearIssueDeBuild() } }
  }
}

// Abre un issue en GitHub para que el equipo reciba la notificacion del build fallido
def crearIssueDeBuild() {
  def estado = currentBuild.currentResult
  writeFile file: 'reports/issue-build.md', text: """El build #${env.BUILD_NUMBER} de Jenkins termino en estado **${estado}**.

- Build: ${env.BUILD_URL}
- Consola: ${env.BUILD_URL}console
- Commit: ${env.GIT_COMMIT ?: 'desconocido'}

Revisar las etapas en rojo y los reportes archivados en el build.

@JhZair
"""
  try {
    sh """gh issue create --repo JhZair/StudyHub \
      --title 'Jenkins: build #${env.BUILD_NUMBER} en estado ${estado}' \
      --label bug \
      --body-file reports/issue-build.md"""
  } catch (err) {
    echo "No se pudo crear el issue en GitHub: ${err}"
  }
}
