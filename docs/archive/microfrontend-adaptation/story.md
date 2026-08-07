Feature: Tetris embeddable as a microfrontend

  As a host application
  I want to embed this Tetris clone as a microfrontend
  So that players get the same menu and gameplay wherever it is hosted

  Background:
    Given the game can be embedded in an arbitrary host page
    And Castlemill is an allowed host but not required
    And embedding uses the simplest approach that works
    And gameplay behavior matches the standalone game

  Scenario: Menu available when embedded
    Given the Tetris microfrontend is loaded in a host page
    When the embedded surface is ready
    Then the same menu the standalone game already has is available
    And the player can start or load a game from that menu

  Scenario: Transparent blank area
    Given the Tetris microfrontend is embedded in a host page
    When the game surface is shown
    Then blank and background areas outside the game UI are transparent
    And the host page shows through those areas

  Scenario: Gameplay unchanged when embedded
    Given a player starts or loads a game from the embedded menu
    When they play (move, rotate, soft-drop, hard-drop, hold, pause, clear lines)
    Then piece movement, scoring, hold, and line clear behave as in the standalone game
    And the playfield and related panels render correctly
