# AuthApi

All URIs are relative to *http://localhost:3000*

| Method | HTTP request | Description |
|------------- | ------------- | -------------|
| [**authCheckGet**](AuthApi.md#authCheckGet) | **GET** /auth/check | Check authentication status |
| [**authLoginPost**](AuthApi.md#authLoginPost) | **POST** /auth/login | Login user |


<a name="authCheckGet"></a>
# **authCheckGet**
> authCheckGet(Authorization)

Check authentication status

    Verify the validity of the current user&#39;s session.

### Parameters

|Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **Authorization** | **String**| token to authorize the request. Format: &#39;{token}&#39; | [default to null] |

### Return type

null (empty response body)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: Not defined

<a name="authLoginPost"></a>
# **authLoginPost**
> _auth_login_post_200_response authLoginPost(Admin)

Login user

    Authenticate a user and return a token.

### Parameters

|Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **Admin** | [**Admin**](../Models/Admin.md)|  | |

### Return type

[**_auth_login_post_200_response**](../Models/_auth_login_post_200_response.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: application/json
- **Accept**: application/json

