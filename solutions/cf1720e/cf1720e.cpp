#include<bits/stdc++.h>
using namespace std;
const int N=505;
int n,k,cnt,d[N][N];

struct box{
    int x1,y1,x2,y2;
}b[N*N];

bool check(int len){
    int m=n-len+1;
    memset(d,0,sizeof d);
    for(int c=1;c<=n*n;++c){
        auto [x1,y1,x2,y2]=b[c];
        if(!x1)continue;
        int u=max(1,x2-len+1),v=min(m,x1);
        int l=max(1,y2-len+1),r=min(m,y1);
        if(u>v || l>r)continue;
        ++d[u][l];
        --d[v+1][l];
        --d[u][r+1];
        ++d[v+1][r+1];
    }

    for(int i=1;i<=m;++i){
        for(int j=1;j<=m;++j){
            d[i][j]+=d[i-1][j]+d[i][j-1]-d[i-1][j-1];
            int left=cnt-d[i][j];
            if(left==k || left==k-1)return true;
        }
    }
    return false;
}

int main(){
    scanf("%d%d",&n,&k);
    for(int i=1;i<=n;++i){
        for(int j=1;j<=n;++j){
            int c;
            scanf("%d",&c);
            if(!b[c].x1){
                b[c]={i,j,i,j};
                ++cnt;
            }
            else{
                b[c].x1=min(b[c].x1,i);
                b[c].y1=min(b[c].y1,j);
                b[c].x2=max(b[c].x2,i);
                b[c].y2=max(b[c].y2,j);
            }
        }
    }

    if(cnt<=k){
        printf("%d\n",k-cnt);
        return 0;
    }
    for(int len=1;len<=n;++len){
        if(check(len)){
            puts("1");
            return 0;
        }
    }
    puts("2");
    return 0;
}
