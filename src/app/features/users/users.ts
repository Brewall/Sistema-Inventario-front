import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatTableModule } from '@angular/material/table';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { User, UserManagementService } from '../../core/services/user-management.service';

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatTableModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatSelectModule,
    MatCardModule,
    MatCheckboxModule,
    MatSnackBarModule
  ],
  templateUrl: './users.html',
  styleUrl: './users.css'
})
export class Users implements OnInit {
  private fb = inject(FormBuilder);
  private userService = inject(UserManagementService);
  private snackBar = inject(MatSnackBar);

  users = signal<User[]>([]);
  isLoading = signal(false);
  isSubmitting = signal(false);
  pendingDelete = signal<{ id: number; nombre: string } | null>(null);

  showForm = signal(false);
  isEditMode = signal(false);
  selectedUserId = signal<number | null>(null);

  userForm: FormGroup = this.fb.group({
    nombre: ['', [Validators.required, Validators.minLength(2)]],
    apellido: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    rol: ['USER', [Validators.required]],
    activo: [true]
  });

  displayedColumns: string[] = ['id', 'nombreCompleto', 'email', 'rol', 'activo', 'acciones'];

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.isLoading.set(true);
    this.userService.getUsers().subscribe({
      next: (data) => {
        this.users.set(data || []);
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
        this.showSnackBar('Error al cargar la lista de usuarios.', 'snackbar-error');
      }
    });
  }

  openCreateForm(): void {
    this.isEditMode.set(false);
    this.selectedUserId.set(null);
    this.userForm.reset({
      nombre: '',
      apellido: '',
      email: '',
      password: '',
      rol: 'USER',
      activo: true
    });
    this.userForm.get('password')?.setValidators([Validators.required, Validators.minLength(6)]);
    this.userForm.get('password')?.updateValueAndValidity();
    this.showForm.set(true);
  }

  openEditForm(user: User): void {
    this.isEditMode.set(true);
    this.selectedUserId.set(user.id || null);
    this.userForm.patchValue({
      nombre: user.nombre,
      apellido: user.apellido,
      email: user.email,
      password: '',
      rol: user.rol,
      activo: user.activo
    });
    this.userForm.get('password')?.setValidators([Validators.minLength(6)]);
    this.userForm.get('password')?.updateValueAndValidity();
    this.showForm.set(true);
  }

  closeForm(): void {
    this.showForm.set(false);
    this.userForm.reset();
  }

  onSubmit(): void {
    if (this.userForm.invalid) {
      this.showSnackBar('Por favor, rellene el formulario correctamente.', 'snackbar-error');
      return;
    }

    this.isSubmitting.set(true);
    const formData = this.userForm.value;

    const payload: User = {
      nombre: formData.nombre,
      apellido: formData.apellido,
      email: formData.email,
      rol: formData.rol,
      activo: formData.activo === null ? true : formData.activo
    };

    if (formData.password) {
      payload.password = formData.password;
    }

    if (this.isEditMode()) {
      const id = this.selectedUserId();
      if (id !== null) {
        const payloadWithId = { ...payload, id };
        this.userService.updateUser(id, payloadWithId).subscribe({
          next: () => {
            this.isSubmitting.set(false);
            this.showForm.set(false);
            this.showSnackBar('Usuario actualizado exitosamente.', 'snackbar-success');
            this.loadUsers();
          },
          error: () => {
            this.isSubmitting.set(false);
            this.showSnackBar('Error al actualizar el usuario.', 'snackbar-error');
          }
        });
      }
    } else {
      const payloadWithId = { ...payload, id: 0 };
      this.userService.createUser(payloadWithId).subscribe({
        next: () => {
          this.isSubmitting.set(false);
          this.showForm.set(false);
          this.showSnackBar('Usuario creado exitosamente.', 'snackbar-success');
          this.loadUsers();
        },
        error: () => {
          this.isSubmitting.set(false);
          this.showSnackBar('Error al registrar el usuario.', 'snackbar-error');
        }
      });
    }
  }

  requestDeleteUser(user: User): void {
    if (!user.id) return;
    this.pendingDelete.set({
      id: user.id,
      nombre: `${user.nombre} ${user.apellido}`.trim()
    });
  }

  cancelDelete(): void {
    this.pendingDelete.set(null);
  }

  confirmDelete(): void {
    const pendingDelete = this.pendingDelete();
    if (!pendingDelete) return;

    this.userService.deleteUser(pendingDelete.id).subscribe({
      next: () => {
        this.pendingDelete.set(null);
        this.showSnackBar('Usuario eliminado exitosamente.', 'snackbar-success');
        this.loadUsers();
      },
      error: () => {
        this.showSnackBar('Error al eliminar el usuario.', 'snackbar-error');
      }
    });
  }

  private showSnackBar(message: string, panelClass: string): void {
    this.snackBar.open(message, 'Cerrar', {
      duration: 3000,
      horizontalPosition: 'right',
      verticalPosition: 'top',
      panelClass: [panelClass]
    });
  }
}
