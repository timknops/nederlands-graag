# DRAFT Documentation

## Introduction, Product Vision & Formatting

Nederlands Graag is a web based learning platform designed to support refugees and newcomers in the Netherlands as they learn the Dutch language. The goal is to provide an accessible learning experience that gives users confidence in real everyday situations such as shopping, health appointments, or introducing themselves to others. The application takes inspiration from modern language learning platforms, while focusing strongly on inclusivity and multilingual accessibility for users who may not yet feel comfortable navigating Dutch interfaces.

The product vision is to create a friendly and highly usable environment where learners can practice Dutch through multiple forms of interaction. The application includes themed lessons, text based exercises, listening comprehension with native audio, pronunciation practice with speech recognition, writing activities, and direct translations to help users connect meaning with context. Learners can track their own progress, set personal goals, and receive feedback as they improve.

As the project evolves, the interface will be available in multiple languages to reduce barriers for first time users. Teachers and volunteers will be able to create accounts and support learners by reviewing their progress when permission is granted. The long term vision is to build a learning experience that motivates consistent improvement, encourages engagement through achievements, and offers direct language skills that matter in daily life in the Netherlands.

## Drivers

The drivers of the project are based on the requirements necessary to deliver a complete learning experience for Dutch language learners. These requirements are derived from the perspective of learners, teachers, and system maintainers.

### Functional Requirements

> Please note these requirements are not final and are subject to change as this draft documentation is worked out

- FR01 User registration with email and password. The system validates the email and stores user data securely so progress can be tracked over time.
- FR02 Login with email and password, including error handling and session management.
- FR03 Profile creation with name, native language, and the ability to update these details.
- FR04 Access to lessons organized into themes related to real world situations.
- FR05 Listening exercises with clear native Dutch audio and replay controls.
- FR06 Speaking exercises allowing microphone input with basic pronunciation feedback.
- FR07 Display of translations for Dutch words and sentences on request.
- FR08 Lesson completion tracking that updates the user profile.
- FR09 Multi language user interface with selectable user preference.
- FR10 Language level selection (A0 to B1) that adjusts lesson recommendations.
- FR11 Multiple choice exercises for vocabulary and grammar with instant feedback.
- FR12 Writing exercises with provided prompts and simple spelling checks.
- FR13 Audio playback for individual words and sentences.
- FR14 Progress indicators per theme showing completion percentage.
- FR15 Social login with Google account.
- FR16 Social login with Facebook account.
- FR17 Setting personal learning goals in the profile.
- FR18 Role play or dialogue based exercises to simulate real conversations.
- FR19 Advanced pronunciation feedback identifying specific sound issues.
- FR20 Daily reminders or notifications to encourage regular learning.
- FR21 Teacher account registration with different dashboard and capabilities.
- FR22 Teacher access to learner progress after receiving permission.
- FR23 Achievement system with badges and visible milestones.
- FR24 Points system to reflect overall performance and activity.
- FR25 Dark mode with saved preference for comfortable low light use.

### Non Functional Requirements

> Please note these requirements are not final and are subject to change as this draft documentation is worked out

- NFR01 The user interface must be intuitive and consistent to reduce cognitive load for new learners.
- NFR02 The platform must perform efficiently on common devices and network speeds to ensure accessibility.
- NFR03 Personal data and authentication must be handled securely using industry standards.
- NFR04 Audio quality must remain high enough for pronunciation and listening exercises to be effective.
- NFR05 Availability and reliability are essential so users can practice daily without interruption.

### Use Case Overview

Primary actors are learners and teachers:

- Learners register, authenticate, select lessons, complete exercises, and track their progress.
- Teachers support learners by viewing progress when allowed.
- The main interaction focuses on learning Dutch through repeated practice in varied forms.

### Use Case Diagram (description)

The system is centered around the learner. The learner interacts with registration, login, lesson modules, progress tracking, and language settings. Teachers connect through a separate branch allowing them to access learner progress with permission. Authentication services interact externally for Google and Facebook login. Audio and speech recognition services support listening and speaking exercises.
