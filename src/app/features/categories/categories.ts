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
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { AuthService } from '../../core/services/auth.service';
import { Category, CategoryService } from '../../core/services/category.service';

@Component({
  selector: 'app-categories',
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
    MatSnackBarModule
  ],
  templateUrl: './categories.html',
  styleUrl: './categories.css'
})
export class Categories implements OnInit {
  private fb = inject(FormBuilder);
  private categoryService = inject(CategoryService);
  private authService = inject(AuthService);
  private snackBar = inject(MatSnackBar);

  categories = signal<Category[]>([]);
  isLoading = signal(false);
  isSubmitting = signal(false);
  pendingDelete = signal<{ id: number; nombre: string } | null>(null);

  showForm = signal(false);
  isEditMode = signal(false);
  selectedCategoryId = signal<number | null>(null);

  categoryForm: FormGroup = this.fb.group({
    nombre: ['', [Validators.required, Validators.minLength(2)]],
    descripcion: ['', [Validators.required]],
    estado: ['ACTIVO', [Validators.required]]
  });

  displayedColumns: string[] = ['id', 'nombre', 'descripcion', 'estado', 'acciones'];

  ngOnInit(): void {
    if (!this.canManage()) {
      this.displayedColumns = ['id', 'nombre', 'descripcion', 'estado'];
    }
    this.loadCategories();
  }

  loadCategories(): void {
    this.isLoading.set(true);
    this.categoryService.getCategories().subscribe({
      next: (data) => {
        this.categories.set(data || []);
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
        this.showSnackBar('Error al cargar las categorías. Intente de nuevo.', 'snackbar-error');
      }
    });
  }

  openCreateForm(): void {
    this.isEditMode.set(false);
    this.selectedCategoryId.set(null);
    this.categoryForm.reset({
      nombre: '',
      descripcion: '',
      estado: 'ACTIVO'
    });
    this.showForm.set(true);
  }

  openEditForm(category: Category): void {
    this.isEditMode.set(true);
    this.selectedCategoryId.set(category.id || null);
    this.categoryForm.patchValue({
      nombre: category.nombre,
      descripcion: category.descripcion,
      estado: category.estado
    });
    this.showForm.set(true);
  }

  closeForm(): void {
    this.showForm.set(false);
    this.categoryForm.reset();
  }

  onSubmit(): void {
    if (this.categoryForm.invalid) {
      this.showSnackBar('Por favor, rellene el formulario correctamente.', 'snackbar-error');
      return;
    }

    this.isSubmitting.set(true);
    const categoryData: Category = this.categoryForm.value;

    if (this.isEditMode()) {
      const id = this.selectedCategoryId();
      if (id !== null) {
        const payload: Category = { ...categoryData, id };
        this.categoryService.updateCategory(id, payload).subscribe({
          next: () => {
            this.isSubmitting.set(false);
            this.showForm.set(false);
            this.showSnackBar('Categoría actualizada exitosamente.', 'snackbar-success');
            this.loadCategories();
          },
          error: () => {
            this.isSubmitting.set(false);
            this.showSnackBar('Error al actualizar la categoría.', 'snackbar-error');
          }
        });
      }
    } else {
      const payload: Category = { ...categoryData, id: 0 };
      this.categoryService.createCategory(payload).subscribe({
        next: () => {
          this.isSubmitting.set(false);
          this.showForm.set(false);
          this.showSnackBar('Categoría creada exitosamente.', 'snackbar-success');
          this.loadCategories();
        },
        error: () => {
          this.isSubmitting.set(false);
          this.showSnackBar('Error al crear la categoría.', 'snackbar-error');
        }
      });
    }
  }

  requestDeleteCategory(category: Category): void {
    if (!category.id) return;
    this.pendingDelete.set({
      id: category.id,
      nombre: category.nombre
    });
  }

  cancelDelete(): void {
    this.pendingDelete.set(null);
  }

  confirmDelete(): void {
    const pendingDelete = this.pendingDelete();
    if (!pendingDelete) return;

    this.categoryService.deleteCategory(pendingDelete.id).subscribe({
      next: () => {
        this.pendingDelete.set(null);
        this.showSnackBar('Categoría eliminada exitosamente.', 'snackbar-success');
        this.loadCategories();
      },
      error: () => {
        this.showSnackBar('Error al eliminar la categoría.', 'snackbar-error');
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

  protected canManage(): boolean {
    return this.authService.getRole() === 'ADMIN';
  }
}
