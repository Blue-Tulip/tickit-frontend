import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  // Defines the custom HTML tag used to display the root component.
  selector: 'app-root',

  // Imports the RouterOutlet directive, which acts as a placeholder
  // where Angular displays the component matching the current URL.
  imports: [RouterOutlet],

  // Defines the HTML template associated with this component.
  templateUrl: './app.html',
})

// Root component of the Angular application.
// It acts as the main entry point for the application's UI.
export class App {}
