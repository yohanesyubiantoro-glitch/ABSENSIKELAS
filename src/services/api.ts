import { ApiResponse } from '../types';

class ApiService {
  private getHeaders(): HeadersInit {
    const token = localStorage.getItem('auth_token');
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  }

  public async get<T = any>(endpoint: string): Promise<ApiResponse<T>> {
    try {
      const res = await fetch(endpoint, {
        method: 'GET',
        headers: this.getHeaders(),
      });
      const data = await res.json();
      return data;
    } catch (error: any) {
      return { success: false, error: error.message || 'Terjadi kesalahan koneksi ke server.' };
    }
  }

  public async post<T = any>(endpoint: string, body: any): Promise<ApiResponse<T>> {
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(body),
      });
      const data = await res.json();
      return data;
    } catch (error: any) {
      return { success: false, error: error.message || 'Terjadi kesalahan koneksi ke server.' };
    }
  }

  public async put<T = any>(endpoint: string, body: any): Promise<ApiResponse<T>> {
    try {
      const res = await fetch(endpoint, {
        method: 'PUT',
        headers: this.getHeaders(),
        body: JSON.stringify(body),
      });
      const data = await res.json();
      return data;
    } catch (error: any) {
      return { success: false, error: error.message || 'Terjadi kesalahan koneksi ke server.' };
    }
  }

  public async patch<T = any>(endpoint: string, body: any): Promise<ApiResponse<T>> {
    try {
      const res = await fetch(endpoint, {
        method: 'PATCH',
        headers: this.getHeaders(),
        body: JSON.stringify(body),
      });
      const data = await res.json();
      return data;
    } catch (error: any) {
      return { success: false, error: error.message || 'Terjadi kesalahan koneksi ke server.' };
    }
  }

  public async delete<T = any>(endpoint: string): Promise<ApiResponse<T>> {
    try {
      const res = await fetch(endpoint, {
        method: 'DELETE',
        headers: this.getHeaders(),
      });
      const data = await res.json();
      return data;
    } catch (error: any) {
      return { success: false, error: error.message || 'Terjadi kesalahan koneksi ke server.' };
    }
  }
}

export const api = new ApiService();
