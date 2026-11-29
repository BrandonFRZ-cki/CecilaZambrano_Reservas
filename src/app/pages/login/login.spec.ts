import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Login } from './login';
import { ActivatedRoute, provideRouter } from '@angular/router';


describe('Login', () => {
  let component: Login;
  let fixture: ComponentFixture<Login>;

  beforeEach(async () => {

    await TestBed.configureTestingModule({
      imports: [Login],

      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              data: {
                titulo: 'Panel de prueba'
              }
            }
          }
        }
      ]
    }).compileComponents();


    fixture = TestBed.createComponent(Login);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
