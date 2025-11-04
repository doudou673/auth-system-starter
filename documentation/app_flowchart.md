flowchart TD
  Start[Start] --> SignUp[Sign Up Page]
  SignUp --> SubmitSignup[Submit Registration]
  SubmitSignup -->|Valid Details| RegistrationSuccess[Registration Successful]
  SubmitSignup -->|Invalid Details| RegistrationError[Registration Error]
  RegistrationSuccess --> SignIn[Sign In Page]
  RegistrationError --> SignUp
  SignIn --> SubmitLogin[Submit Login]
  SubmitLogin -->|Valid Credentials| LoginSuccess[Login Successful]
  SubmitLogin -->|Invalid Credentials| LoginError[Login Error]
  LoginSuccess --> Dashboard[Dashboard Page]
  LoginError --> SignIn
  SignIn --> ForgotPassword[Forgot Password Page]
  ForgotPassword --> SubmitRequest[Submit Email]
  SubmitRequest -->|Email Found| RequestSuccess[Request Success]
  SubmitRequest -->|Email Not Found| RequestError[Request Error]
  RequestSuccess --> ResetPassword[Reset Password Page]
  RequestError --> ForgotPassword
  ResetPassword --> SubmitReset[Submit New Password]
  SubmitReset -->|Valid Token| ResetSuccess[Reset Successful]
  SubmitReset -->|Invalid Or Expired Token| ResetError[Reset Error]
  ResetSuccess --> SignIn
  ResetError --> ResetPassword
  Dashboard --> End[End]