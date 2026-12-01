@echo off
rem Inicia o backend Java (porta 8080). Pode dar dois cliques neste arquivo.
cd /d "%~dp0"
if not exist ".mvn\wrapper\maven-wrapper.properties" (
    mkdir ".mvn\wrapper" 2>nul
    > ".mvn\wrapper\maven-wrapper.properties" (
        echo wrapperVersion=3.3.4
        echo distributionType=only-script
        echo distributionUrl=https://repo.maven.apache.org/maven2/org/apache/maven/apache-maven/3.9.16/apache-maven-3.9.16-bin.zip
    )
)
call mvnw.cmd spring-boot:run
pause
