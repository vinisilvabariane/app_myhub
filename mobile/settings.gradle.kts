pluginManagement {
    repositories {
        google {
            content {
                includeGroupByRegex("com\\.android.*")
                includeGroupByRegex("com\\.google.*")
                includeGroupByRegex("androidx.*")
            }
        }
        mavenCentral()
        gradlePluginPortal()
    }
}
plugins {
    id("org.gradle.toolchains.foojay-resolver-convention") version "1.0.0"
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}

rootProject.name = "myhub"
include(":app")
include(":core:model")
include(":core:data")
include(":core:domain")
include(":core:designsystem")
include(":feature:welcome")
include(":feature:hub")
include(":feature:finance")
include(":feature:reserves")
include(":feature:agenda")
include(":feature:tasks")
include(":feature:notes")
include(":feature:settings")
