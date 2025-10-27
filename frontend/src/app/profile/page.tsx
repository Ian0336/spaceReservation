"use client";

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { useLiff } from '@/store/LiffContext';
import { usersAPI } from '@/lib/api';
import { toast } from 'react-toastify';
import { User } from '@/lib/type';

export default function ProfilePage() {
  const { user: contextUser, userId, loading: liffLoading, refreshUser } = useLiff();
  const [user, setUser] = useState<User | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
  });

  useEffect(() => {
    if (contextUser) {
      setUser(contextUser);
      setFormData({
        name: contextUser.name || '',
        email: contextUser.email || '',
        phone: contextUser.phone || '',
      });
    }
  }, [contextUser]);

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSave = async () => {
    if (!userId) {
      toast.error('User ID not found');
      return;
    }

    try {
      setLoading(true);
      const updatedUser = await usersAPI.update(userId, {
        name: formData.name,
        email: formData.email,
        phone: formData.phone || undefined,
      });
      
      setUser(updatedUser);
      setIsEditing(false);
      await refreshUser();
      toast.success('個人資料已更新');
    } catch (error) {
      console.error('Failed to update profile:', error);
      toast.error((error as Error).message || '更新失敗，請稍後再試');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    if (user) {
      setFormData({
        name: user.name || '',
        email: user.email || '',
        phone: user.phone || '',
      });
    }
    setIsEditing(false);
  };

  if (liffLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <div className="text-center">
          <div className="text-lg">loading...</div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <div className="text-center">
          <div className="text-lg">無法載入個人資料</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto p-4 space-y-6">
        {/* Header */}
        <header className="flex items-center justify-between border-b border-border pb-4">
          <h1 className="text-2xl font-bold">個人資料</h1>
          {!isEditing && (
            <button
              onClick={() => setIsEditing(true)}
              className="rounded bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 transition"
            >
              編輯
            </button>
          )}
        </header>

        {/* Profile Picture */}
        <div className="flex justify-center">
          <div className="relative">
            {user.picture_url ? (
              <div className="relative w-32 h-32">
                <Image
                  src={user.picture_url}
                  alt={user.name}
                  width={128}
                  height={128}
                  className="rounded-full object-cover border-4 border-border"
                  unoptimized
                />
              </div>
            ) : (
              <div className="w-32 h-32 rounded-full bg-muted flex items-center justify-center border-4 border-border">
                <span className="text-4xl font-bold text-muted-foreground">
                  {user.name.charAt(0).toUpperCase()}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Profile Information */}
        <div className="bg-card rounded-lg border border-border p-6 space-y-4">
          {/* User ID */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
              使用者 ID
            </label>
            <div className="text-sm bg-muted px-3 py-2 rounded border border-border">
              {user.id}
            </div>
          </div>

          {/* Name */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
              姓名 
            </label>
            {isEditing ? (
              <input
                type="text"
                value={formData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                className="w-full rounded border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                required
              />
            ) : (
              <div className="text-sm px-3 py-2 rounded border border-border">
                {user.name}
              </div>
            )}
          </div>

          {/* Email */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
              電子郵件
            </label>
            {isEditing ? (
              <input
                type="email"
                value={formData.email}
                onChange={(e) => handleInputChange('email', e.target.value)}
                className="w-full rounded border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder="請輸入電子郵件"
              />
            ) : (
              <div className="text-sm px-3 py-2 rounded border border-border">
                {user.email || '未設定'}
              </div>
            )}
          </div>

          {/* Phone */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
              電話號碼
            </label>
            {isEditing ? (
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => handleInputChange('phone', e.target.value)}
                className="w-full rounded border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder="請輸入電話號碼"
              />
            ) : (
              <div className="text-sm px-3 py-2 rounded border border-border">
                {user.phone || '未設定'}
              </div>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        {isEditing && (
          <div className="flex gap-3 justify-end">
            <button
              onClick={handleCancel}
              disabled={loading}
              className="rounded border border-border px-6 py-2 text-sm font-semibold hover:bg-muted transition disabled:opacity-50"
            >
              取消
            </button>
            <button
              onClick={handleSave}
              disabled={loading || !formData.name}
              className="rounded bg-primary px-6 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 transition disabled:opacity-50"
            >
              {loading ? '儲存中...' : '儲存'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}